import type {
  AnalysisStage,
  CommitHighlight,
  DeveloperAnalysis,
  GitHubUserProfile,
  ProfileRepoSummary,
} from '../types/repo'
import { GitHubApiError, isAbortError } from './github'
import { fetchAvatarDataUrl } from './avatar'
import { getLanguageColor } from './languageColors'
import {
  buildDeveloperAnalysis,
  type RawGitHubEvent,
} from './profileAnalytics'

const GITHUB_API_BASE = 'https://api.github.com'
const PROFILE_CACHE_PREFIX = 'codenagri.profile.v2:'
const TOKEN_SESSION_KEY = 'codenagri.ghToken.session'
const CACHE_TTL_MS = 30 * 60 * 1000
const CACHE_MAX_BYTES = 1_500_000
const REQUEST_TIMEOUT_MS = 25_000
const TOP_LANG_REPOS = 5
const TOP_DEEP_COMMIT_REPOS = 6

const memoryCache = new Map<string, DeveloperAnalysis>()

interface CachedProfileEnvelope {
  savedAt: number
  analysis: DeveloperAnalysis
}

interface RawGitHubUser {
  login: string
  name?: string | null
  avatar_url?: string
  bio?: string | null
  company?: string | null
  location?: string | null
  blog?: string | null
  twitter_username?: string | null
  followers?: number
  following?: number
  public_repos?: number
  public_gists?: number
  created_at?: string
  html_url?: string
}

interface RawGitHubRepo {
  name: string
  full_name: string
  description?: string | null
  html_url: string
  language?: string | null
  stargazers_count?: number
  forks_count?: number
  size?: number
  fork?: boolean
  archived?: boolean
  topics?: string[]
  pushed_at?: string
  updated_at?: string
  default_branch?: string
}

interface RawGitHubCommit {
  sha?: string
  html_url?: string
  commit?: {
    message?: string
    author?: {
      date?: string
    }
  }
}

export function loadSessionToken(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.sessionStorage.getItem(TOKEN_SESSION_KEY)?.trim() ?? ''
  } catch {
    return ''
  }
}

export function saveSessionToken(token: string): void {
  if (typeof window === 'undefined') return
  try {
    const clean = token.trim()
    if (clean) {
      window.sessionStorage.setItem(TOKEN_SESSION_KEY, clean)
    } else {
      window.sessionStorage.removeItem(TOKEN_SESSION_KEY)
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function readProfileCache(key: string): DeveloperAnalysis | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(`${PROFILE_CACHE_PREFIX}${key}`)
    if (!raw) return null
    const env = JSON.parse(raw) as CachedProfileEnvelope
    if (
      !env ||
      typeof env.savedAt !== 'number' ||
      Date.now() - env.savedAt > CACHE_TTL_MS ||
      !env.analysis?.profile?.login
    ) {
      window.sessionStorage.removeItem(`${PROFILE_CACHE_PREFIX}${key}`)
      return null
    }
    return env.analysis
  } catch {
    return null
  }
}

function writeProfileCache(key: string, analysis: DeveloperAnalysis): void {
  if (typeof window === 'undefined') return
  try {
    const serialized = JSON.stringify({
      savedAt: Date.now(),
      analysis,
    } satisfies CachedProfileEnvelope)
    if (serialized.length > CACHE_MAX_BYTES) return
    window.sessionStorage.setItem(`${PROFILE_CACHE_PREFIX}${key}`, serialized)
  } catch {
    // Ignore quota errors
  }
}

export function clearProfileCache(): void {
  memoryCache.clear()
  if (typeof window === 'undefined') return
  try {
    const keys: string[] = []
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i)
      if (k && k.startsWith(PROFILE_CACHE_PREFIX)) keys.push(k)
    }
    for (const k of keys) window.sessionStorage.removeItem(k)
  } catch {
    // Ignore
  }
}

function createTimedSignal(external?: AbortSignal): {
  signal: AbortSignal
  didTimeout: () => boolean
  cleanup: () => void
} {
  const controller = new AbortController()
  let timedOut = false
  const onAbort = () => controller.abort()
  if (external) {
    if (external.aborted) controller.abort()
    else external.addEventListener('abort', onAbort, { once: true })
  }
  const timer = globalThis.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      globalThis.clearTimeout(timer)
      external?.removeEventListener('abort', onAbort)
    },
  }
}

async function fetchGitHubProfileJson<T>(
  url: string,
  options: { token?: string; signal?: AbortSignal } = {},
): Promise<T> {
  const { signal, didTimeout, cleanup } = createTimedSignal(options.signal)
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  }
  const cleanToken = options.token?.trim()
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`
  }

  let response: Response
  try {
    response = await fetch(url, { headers, signal })
  } catch (err) {
    cleanup()
    if (didTimeout()) {
      throw new GitHubApiError(
        'network',
        'GitHub took too long to respond (>25s). Please try again.',
      )
    }
    if (isAbortError(err) || options.signal?.aborted) throw err
    throw new GitHubApiError(
      'network',
      'Could not reach GitHub. Check your internet connection and try again.',
    )
  }

  const rateRemaining = response.headers.get('x-ratelimit-remaining')
  if (response.status === 429 || (response.status === 403 && rateRemaining === '0')) {
    cleanup()
    const resetHeader = response.headers.get('x-ratelimit-reset')
    const resetSec = resetHeader ? Number(resetHeader) : NaN
    const resetAt =
      Number.isFinite(resetSec) && resetSec > 0 ? resetSec * 1000 : undefined
    throw new GitHubApiError(
      'rate_limit',
      'GitHub API rate limit reached (60 req/hr without a token). Add an optional token or wait for reset.',
      { status: response.status, resetAt },
    )
  }

  if (response.status === 401) {
    cleanup()
    throw new GitHubApiError(
      'private_or_forbidden',
      'GitHub rejected the supplied token (HTTP 401). Clear or update your token and retry.',
      { status: 401 },
    )
  }

  if (response.status === 404) {
    cleanup()
    throw new GitHubApiError(
      'not_found',
      'GitHub profile not found — double-check the username spelling.',
      { status: 404 },
    )
  }

  if (response.status === 403) {
    cleanup()
    throw new GitHubApiError(
      'private_or_forbidden',
      'GitHub denied access to this profile or resource.',
      { status: 403 },
    )
  }

  if (!response.ok) {
    cleanup()
    throw new GitHubApiError(
      'network',
      `GitHub API responded with status ${response.status}. Please try again shortly.`,
      { status: response.status },
    )
  }

  try {
    return (await response.json()) as T
  } catch (err) {
    if (isAbortError(err) || options.signal?.aborted) throw err
    throw new GitHubApiError(
      'network',
      'Received an unexpected response from GitHub.',
    )
  } finally {
    cleanup()
  }
}

export async function fetchDeveloperAnalysis(
  rawUsername: string,
  options?: {
    bypassCache?: boolean
    deepCommitScan?: boolean
    token?: string
    signal?: AbortSignal
    onProgress?: (stage: AnalysisStage) => void
  },
): Promise<DeveloperAnalysis> {
  const username = rawUsername.trim().replace(/^@+/, '')
  const deepCommitScan = Boolean(options?.deepCommitScan)
  const token = options?.token?.trim() || loadSessionToken()
  const cacheKey = `${username.toLowerCase()}:${deepCommitScan ? 'deep' : 'std'}`

  if (!options?.bypassCache) {
    const mem = memoryCache.get(cacheKey)
    if (mem) return { ...mem, fromCache: true }
    const sess = readProfileCache(cacheKey)
    if (sess) {
      memoryCache.set(cacheKey, sess)
      return { ...sess, fromCache: true }
    }
  }

  let apiCallsUsed = 0
  const encUser = encodeURIComponent(username)

  options?.onProgress?.('metadata')

  // Step 1: Parallel fetch of profile, repos, and recent public events
  const [userData, reposData, eventsData] = await Promise.all([
    fetchGitHubProfileJson<RawGitHubUser>(
      `${GITHUB_API_BASE}/users/${encUser}`,
      { token, signal: options?.signal },
    ).finally(() => {
      apiCallsUsed += 1
    }),
    fetchGitHubProfileJson<RawGitHubRepo[]>(
      `${GITHUB_API_BASE}/users/${encUser}/repos?sort=updated&per_page=100`,
      { token, signal: options?.signal },
    ).finally(() => {
      apiCallsUsed += 1
    }),
    fetchGitHubProfileJson<RawGitHubEvent[]>(
      `${GITHUB_API_BASE}/users/${encUser}/events/public?per_page=100`,
      { token, signal: options?.signal },
    )
      .catch((err) => {
        if (isAbortError(err)) throw err
        return [] as RawGitHubEvent[]
      })
      .finally(() => {
        apiCallsUsed += 1
      }),
  ])

  const repos: ProfileRepoSummary[] = (Array.isArray(reposData) ? reposData : []).map(
    (r) => ({
      name: r.name,
      fullName: r.full_name,
      description: r.description ?? null,
      htmlUrl: r.html_url,
      language: r.language?.trim() || 'Other',
      languagesBytes: {},
      stargazersCount:
        typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
      forksCount: typeof r.forks_count === 'number' ? r.forks_count : 0,
      sizeKb: typeof r.size === 'number' ? r.size : 0,
      isFork: Boolean(r.fork),
      isArchived: Boolean(r.archived),
      topics: Array.isArray(r.topics) ? r.topics.slice(0, 6) : [],
      pushedAt: r.pushed_at ?? r.updated_at ?? new Date().toISOString(),
      updatedAt: r.updated_at ?? r.pushed_at ?? new Date().toISOString(),
      defaultBranch: r.default_branch ?? 'main',
      recentCommitsCount: 0,
      recentCommitMessages: [],
    }),
  )

  const originalSorted = repos
    .filter((r) => !r.isFork)
    .sort(
      (a, b) =>
        b.stargazersCount - a.stargazersCount ||
        Date.parse(b.pushedAt) - Date.parse(a.pushedAt),
    )

  const langTargetCount = token ? 10 : TOP_LANG_REPOS
  const langTargets = originalSorted.slice(0, langTargetCount)

  options?.onProgress?.('tree')

  // Step 2: Parallel avatar inline + multi-language byte breakdown for top repos
  const [avatarDataUrl] = await Promise.all([
    fetchAvatarDataUrl(
      userData.avatar_url ?? '',
      userData.login,
      userData.name ?? null,
      options?.signal,
    ),
    ...langTargets.map(async (repo) => {
      try {
        const langMap = await fetchGitHubProfileJson<Record<string, number>>(
          `${GITHUB_API_BASE}/repos/${repo.fullName}/languages`,
          { token, signal: options?.signal },
        )
        apiCallsUsed += 1
        if (langMap && typeof langMap === 'object') {
          repo.languagesBytes = langMap
          const topEntry = Object.entries(langMap).sort((a, b) => b[1] - a[1])[0]
          if (topEntry && repo.language === 'Other') {
            repo.language = topEntry[0]
          }
        }
      } catch (err) {
        if (isAbortError(err)) throw err
        // Soft-fail individual language breakdown so profile still renders
      }
    }),
  ])

  // Step 3: Optional deep commit scan across top original repos
  const deepCommits: CommitHighlight[] = []
  if (deepCommitScan) {
    const commitTargetCount = token ? 10 : TOP_DEEP_COMMIT_REPOS
    const commitTargets = originalSorted.slice(0, commitTargetCount)
    await Promise.all(
      commitTargets.map(async (repo) => {
        try {
          const list = await fetchGitHubProfileJson<RawGitHubCommit[]>(
            `${GITHUB_API_BASE}/repos/${repo.fullName}/commits?author=${encodeURIComponent(userData.login)}&per_page=30`,
            { token, signal: options?.signal },
          )
          apiCallsUsed += 1
          if (Array.isArray(list)) {
            repo.recentCommitsCount = Math.max(
              repo.recentCommitsCount,
              list.length,
            )
            const langColor = getLanguageColor(repo.language)
            for (const c of list) {
              const sha = c.sha ?? ''
              const msg = (c.commit?.message ?? '').split('\n')[0].trim()
              const date = c.commit?.author?.date ?? repo.pushedAt
              if (!sha || !msg) continue
              if (repo.recentCommitMessages.length < 4) {
                repo.recentCommitMessages.push(msg)
              }
              deepCommits.push({
                sha: sha.slice(0, 7),
                repoFullName: repo.fullName,
                message: msg,
                date,
                url:
                  c.html_url ??
                  `https://github.com/${repo.fullName}/commit/${sha}`,
                primaryLanguage: repo.language,
                languageColor: langColor,
              })
            }
          }
        } catch (err) {
          if (isAbortError(err)) throw err
          // Soft-fail individual repo commits
        }
      }),
    )
  }

  const profile: GitHubUserProfile = {
    login: userData.login,
    name: userData.name ?? null,
    avatarUrl: userData.avatar_url ?? '',
    avatarDataUrl,
    bio: userData.bio ?? null,
    company: userData.company ?? null,
    location: userData.location ?? null,
    blog: userData.blog?.trim() || null,
    twitterUsername: userData.twitter_username ?? null,
    followers: typeof userData.followers === 'number' ? userData.followers : 0,
    following: typeof userData.following === 'number' ? userData.following : 0,
    publicRepos:
      typeof userData.public_repos === 'number'
        ? userData.public_repos
        : repos.length,
    publicGists:
      typeof userData.public_gists === 'number' ? userData.public_gists : 0,
    createdAt: userData.created_at ?? new Date().toISOString(),
    htmlUrl: userData.html_url ?? `https://github.com/${userData.login}`,
  }

  options?.onProgress?.('scoring')

  const analysis = buildDeveloperAnalysis({
    profile,
    repos,
    events: Array.isArray(eventsData) ? eventsData : [],
    deepCommits,
    deepScanCompleted: deepCommitScan,
    apiCallsUsed,
  })

  memoryCache.set(cacheKey, analysis)
  writeProfileCache(cacheKey, analysis)
  return analysis
}
