import type { SearchMode } from '../types/repo'
import { GitHubApiError } from './github'

export type ParsedGitHubInput =
  | { kind: 'repo'; owner: string; repo: string }
  | { kind: 'profile'; username: string }

const USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/
const REPO_SEGMENT_RE = /^[A-Za-z0-9._-]+$/

const RESERVED_GITHUB_PATHS = new Set([
  'about',
  'blog',
  'collections',
  'contact',
  'enterprise',
  'explore',
  'features',
  'issues',
  'login',
  'marketplace',
  'new',
  'notifications',
  'organizations',
  'orgs',
  'pricing',
  'pulls',
  'search',
  'security',
  'settings',
  'signup',
  'site',
  'sponsors',
  'topics',
  'trending',
])

export function isValidGitHubUsername(raw: string): boolean {
  const trimmed = raw.trim().replace(/^@+/, '')
  if (!trimmed || !USERNAME_RE.test(trimmed)) return false
  if (RESERVED_GITHUB_PATHS.has(trimmed.toLowerCase())) return false
  return true
}

function isValidRepoSegment(seg: string): boolean {
  return (
    seg.length > 0 &&
    seg !== '.' &&
    seg !== '..' &&
    REPO_SEGMENT_RE.test(seg)
  )
}

export function parseGitHubInput(
  raw: string,
  mode: SearchMode = 'auto',
): ParsedGitHubInput {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new GitHubApiError(
      'invalid_input',
      mode === 'profile'
        ? 'Enter a GitHub username like "Sarthak702-droid" or paste a profile URL.'
        : 'Enter a GitHub username (e.g. "torvalds") or repository (e.g. "facebook/react").',
    )
  }

  // Handle @username directly
  if (trimmed.startsWith('@')) {
    const clean = trimmed.replace(/^@+/, '')
    if (!isValidGitHubUsername(clean)) {
      throw new GitHubApiError(
        'invalid_input',
        'That does not look like a valid GitHub username.',
      )
    }
    if (mode === 'repo') {
      throw new GitHubApiError(
        'invalid_input',
        'Switch to Profile mode or enter "owner/repo" to analyze a repository.',
      )
    }
    return { kind: 'profile', username: clean }
  }

  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) || /^(www\.)?github\.com\//i.test(trimmed)

  if (looksLikeUrl) {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    let parsedUrl: URL
    try {
      parsedUrl = new URL(withProtocol)
    } catch {
      throw new GitHubApiError(
        'invalid_input',
        'That does not look like a valid GitHub URL. Try "username" or "owner/repo".',
      )
    }

    const host = parsedUrl.hostname.toLowerCase()
    if (host !== 'github.com' && host !== 'www.github.com') {
      throw new GitHubApiError(
        'invalid_input',
        'Only public github.com profiles and repositories are supported.',
      )
    }

    const segments = parsedUrl.pathname.split('/').filter(Boolean)
    if (segments.length === 0) {
      throw new GitHubApiError(
        'invalid_input',
        'Paste a GitHub profile URL or repository URL (e.g. github.com/torvalds).',
      )
    }

    if (segments.length === 1) {
      const username = segments[0]
      if (!isValidGitHubUsername(username)) {
        throw new GitHubApiError(
          'invalid_input',
          'That GitHub profile URL does not contain a valid username.',
        )
      }
      if (mode === 'repo') {
        throw new GitHubApiError(
          'invalid_input',
          'Include a repository name (e.g. github.com/owner/repo) or switch to Profile mode.',
        )
      }
      return { kind: 'profile', username }
    }

    // Two or more segments → repo URL (unless explicitly forced to profile)
    const owner = segments[0]
    if (mode === 'profile') {
      if (!isValidGitHubUsername(owner)) {
        throw new GitHubApiError(
          'invalid_input',
          'Could not extract a valid GitHub username from that URL.',
        )
      }
      return { kind: 'profile', username: owner }
    }

    const repo = segments[1].replace(/\.git$/i, '')
    if (!isValidRepoSegment(owner) || !isValidRepoSegment(repo)) {
      throw new GitHubApiError(
        'invalid_input',
        'Repository owner or name contains unsupported characters.',
      )
    }
    return { kind: 'repo', owner, repo }
  }

  // Plain text without protocol/domain
  const normalized = trimmed.replace(/^\/+|\/+$/g, '')
  const parts = normalized.split('/').filter(Boolean)

  if (parts.length === 1) {
    const username = parts[0]
    if (!isValidGitHubUsername(username)) {
      throw new GitHubApiError(
        'invalid_input',
        'Enter a valid GitHub username (letters, numbers, single hyphens) or "owner/repo".',
      )
    }
    if (mode === 'repo') {
      throw new GitHubApiError(
        'invalid_input',
        'Use "owner/repo" for Repository mode, or switch to Auto / Profile mode.',
      )
    }
    return { kind: 'profile', username }
  }

  if (
    parts.length >= 2 &&
    (parts.length === 2 || parts[2] === 'tree' || parts[2] === 'blob')
  ) {
    const owner = parts[0]
    if (mode === 'profile') {
      if (!isValidGitHubUsername(owner)) {
        throw new GitHubApiError(
          'invalid_input',
          'Enter a valid GitHub username.',
        )
      }
      return { kind: 'profile', username: owner }
    }
    const repo = parts[1].replace(/\.git$/i, '')
    if (!isValidRepoSegment(owner) || !isValidRepoSegment(repo)) {
      throw new GitHubApiError(
        'invalid_input',
        'Repository owner or name contains unsupported characters.',
      )
    }
    return { kind: 'repo', owner, repo }
  }

  throw new GitHubApiError(
    'invalid_input',
    'Use "username" for a profile, "owner/repo" for a repo, or paste a full GitHub URL.',
  )
}
