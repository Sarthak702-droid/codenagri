import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import {
  BarChart3,
  Clock,
  Command,
  Map as MapIcon,
  Share2,
  Table2,
} from 'lucide-react'
import type {
  AnalysisStage,
  DeveloperAnalysis,
  FileEntry,
  ProfileTemplateId,
  ProfileWorkspaceTab,
  RecentAudit,
  RepoAnalysis,
  SearchMode,
  WorkspaceTab,
  ZoneId,
} from './types/repo'
import { GitHubApiError, fetchRepoAnalysis, isAbortError } from './lib/github'
import {
  fetchDeveloperAnalysis,
  loadSessionToken,
  saveSessionToken,
} from './lib/githubProfile'
import { parseGitHubInput } from './lib/inputParser'
import { celebrateVastuCompliant } from './lib/celebrate'
import { loadRecentAudits, saveRecentAudit } from './lib/history'
import { ProductPreviewFrame } from './components/ProductPreviewFrame'
import { LandingShowcase } from './components/LandingShowcase'
import { RadarLoader } from './components/RadarLoader'
import { SearchBar } from './components/SearchBar'
import { ErrorBanner } from './components/ErrorBanner'

// Lazy-load heavy report/chart/overlay modules so initial landing paint stays tiny.
const loadVastuScorePanel = () =>
  import('./components/VastuScorePanel').then((m) => ({
    default: m.VastuScorePanel,
  }))
const loadTechParkMap = () =>
  import('./components/TechParkMap').then((m) => ({ default: m.TechParkMap }))
const loadAnalyticsPanel = () =>
  import('./components/AnalyticsPanel').then((m) => ({
    default: m.AnalyticsPanel,
  }))
const loadFileExplorer = () =>
  import('./components/FileExplorer').then((m) => ({ default: m.FileExplorer }))
const loadReportCard = () =>
  import('./components/ReportCard').then((m) => ({ default: m.ReportCard }))
const loadFileInspectorDrawer = () =>
  import('./components/FileInspectorDrawer').then((m) => ({
    default: m.FileInspectorDrawer,
  }))
const loadCommandPalette = () =>
  import('./components/CommandPalette').then((m) => ({
    default: m.CommandPalette,
  }))
const loadProfileWorkspace = () =>
  import('./components/ProfileWorkspace').then((m) => ({
    default: m.ProfileWorkspace,
  }))

const VastuScorePanel = lazy(loadVastuScorePanel)
const TechParkMap = lazy(loadTechParkMap)
const AnalyticsPanel = lazy(loadAnalyticsPanel)
const FileExplorer = lazy(loadFileExplorer)
const ReportCard = lazy(loadReportCard)
const FileInspectorDrawer = lazy(loadFileInspectorDrawer)
const CommandPalette = lazy(loadCommandPalette)
const ProfileWorkspace = lazy(loadProfileWorkspace)

function SectionSkeleton({ height = 'h-48' }: { height?: string }) {
  return (
    <div
      className={`${height} w-full animate-pulse rounded-xl border border-white/[0.08] bg-[#101013]`}
    />
  )
}

const PRESETS = ['facebook/react', 'vercel/next.js', 'lodash/lodash'] as const

const WORKSPACE_TABS: ReadonlyArray<{
  id: WorkspaceTab
  label: string
  keyHint: string
  icon: typeof MapIcon
}> = [
  { id: 'map', label: 'Map', keyHint: '1', icon: MapIcon },
  { id: 'analytics', label: 'Analytics', keyHint: '2', icon: BarChart3 },
  { id: 'explorer', label: 'Explorer', keyHint: '3', icon: Table2 },
  { id: 'card', label: 'Share Card', keyHint: '4', icon: Share2 },
]

const VALID_TEMPLATES = new Set<ProfileTemplateId>([
  'obsidian',
  'editorial',
  'bento',
  'terminal',
])

function syncRepoUrlParam(repoFullName: string | null): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (repoFullName) {
    url.searchParams.set('repo', repoFullName)
    url.searchParams.delete('user')
    url.searchParams.delete('template')
  } else {
    url.searchParams.delete('repo')
  }
  window.history.replaceState({}, '', url.toString())
}

function syncUserUrlParam(
  username: string | null,
  template?: ProfileTemplateId,
): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (username) {
    url.searchParams.set('user', username)
    if (template) url.searchParams.set('template', template)
    url.searchParams.delete('repo')
  } else {
    url.searchParams.delete('user')
    url.searchParams.delete('template')
  }
  window.history.replaceState({}, '', url.toString())
}

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="grid h-6 w-6 grid-cols-2 grid-rows-2 gap-[2px] rounded-[5px] border border-white/[0.14] bg-[#141418] p-[3px]"
    >
      <span className="rounded-[1px] bg-[#10B981]" />
      <span className="rounded-[1px] bg-[#F59E0B]" />
      <span className="rounded-[1px] bg-[#52525B]" />
      <span className="rounded-[1px] bg-[#EF4444]" />
    </span>
  )
}

export default function App() {
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return ''
    const params = new URLSearchParams(window.location.search)
    return (
      params.get('repo')?.trim() ||
      params.get('user')?.trim() ||
      ''
    )
  })
  const [searchMode, setSearchMode] = useState<SearchMode>('auto')
  const [token, setToken] = useState<string>(() => loadSessionToken())
  const [lastAttempt, setLastAttempt] = useState<string | null>(null)
  const [loadingKind, setLoadingKind] = useState<'repo' | 'profile'>('repo')
  const [loadingStage, setLoadingStage] = useState<AnalysisStage>('metadata')
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null)
  const [profileAnalysis, setProfileAnalysis] = useState<DeveloperAnalysis | null>(null)
  const [profileTab, setProfileTab] = useState<ProfileWorkspaceTab>('templates')
  const [selectedTemplate, setSelectedTemplate] = useState<ProfileTemplateId>(() => {
    if (typeof window === 'undefined') return 'obsidian'
    const raw = new URLSearchParams(window.location.search).get('template')?.trim() as ProfileTemplateId | undefined
    return raw && VALID_TEMPLATES.has(raw) ? raw : 'obsidian'
  })
  const [isDeepScanning, setIsDeepScanning] = useState(false)
  const [exportTrigger, setExportTrigger] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<GitHubApiError | null>(null)
  const [roastOpen, setRoastOpen] = useState(false)
  const [featuredRoast, setFeaturedRoast] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('map')
  const [activeZone, setActiveZone] = useState<ZoneId | null>(null)
  const [currentFolder, setCurrentFolder] = useState('')
  const [inspectedFile, setInspectedFile] = useState<FileEntry | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteMounted, setPaletteMounted] = useState(false)
  const [recentAudits, setRecentAudits] = useState<RecentAudit[]>(() =>
    loadRecentAudits(),
  )

  const requestIdRef = useRef(0)
  const abortControllerRef = useRef<AbortController | null>(null)
  const bootedFromUrlRef = useRef(false)
  const workspaceTabsRef = useRef<HTMLDivElement | null>(null)

  const openPalette = useCallback(() => {
    setPaletteMounted(true)
    setPaletteOpen(true)
  }, [])

  const togglePalette = useCallback(() => {
    setPaletteMounted(true)
    setPaletteOpen((open) => !open)
  }, [])

  // Warm heavy report chunks quietly after landing paints (zero API calls)
  useEffect(() => {
    const prefetch = () => {
      void loadVastuScorePanel()
      void loadTechParkMap()
      void loadReportCard()
      void loadProfileWorkspace()
    }
    if (typeof window === 'undefined') return
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 2500 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = globalThis.setTimeout(prefetch, 1200)
    return () => globalThis.clearTimeout(timer)
  }, [])

  // Abort any in-flight GitHub request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const runAnalysis = useCallback(
    async (
      rawInput: string,
      options?: {
        bypassCache?: boolean
        targetTab?: WorkspaceTab
        modeOverride?: SearchMode
        deepCommitScan?: boolean
      },
    ) => {
      const trimmed = rawInput.trim()
      if (!trimmed) {
        setError(
          new GitHubApiError(
            'invalid_input',
            'Enter a GitHub username (e.g. Sarthak702-droid) or repo (e.g. facebook/react).',
          ),
        )
        return
      }

      let parsed: ReturnType<typeof parseGitHubInput>
      try {
        parsed = parseGitHubInput(trimmed, options?.modeOverride ?? searchMode)
      } catch (err) {
        setError(
          err instanceof GitHubApiError
            ? err
            : new GitHubApiError('invalid_input', 'Invalid GitHub input.'),
        )
        return
      }

      const currentId = requestIdRef.current + 1
      requestIdRef.current = currentId
      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller

      setLastAttempt(trimmed)
      setError(null)
      setLoadingKind(parsed.kind)
      setLoadingStage('metadata')
      setIsLoading(true)
      setRoastOpen(false)
      setFeaturedRoast(null)
      setActiveZone(null)
      setCurrentFolder('')
      setDrawerOpen(false)
      if (typeof window !== 'undefined' && window.scrollY > 80) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      if (options?.targetTab) {
        setActiveTab(options.targetTab)
      } else {
        setActiveTab('map')
      }

      const handleStageProgress = (stage: AnalysisStage) => {
        if (requestIdRef.current === currentId) {
          setLoadingStage(stage)
        }
      }

      try {
        if (parsed.kind === 'profile') {
          const profileResult = await fetchDeveloperAnalysis(parsed.username, {
            bypassCache: options?.bypassCache,
            deepCommitScan: options?.deepCommitScan,
            token,
            signal: controller.signal,
            onProgress: handleStageProgress,
          })
          if (requestIdRef.current !== currentId) return

          setAnalysis(null)
          setProfileAnalysis(profileResult)
          setQuery(profileResult.profile.login)
          syncUserUrlParam(profileResult.profile.login, selectedTemplate)

          const updatedHistory = saveRecentAudit({
            fullName: `@${profileResult.profile.login}`,
            score: profileResult.vastuScore,
            verdictTone: profileResult.verdictTone,
            kind: 'profile',
            avatarUrl: profileResult.profile.avatarUrl,
          })
          setRecentAudits(updatedHistory)

          if (profileResult.fromCache) {
            toast.info(`Loaded @${profileResult.profile.login} from cache`, {
              description: 'Zero GitHub API quota spent.',
            })
          } else if (profileResult.vastuScore >= 80) {
            celebrateVastuCompliant()
            toast.success(
              `@${profileResult.profile.login} is Vastu Compliant (${profileResult.vastuScore}/100)`,
            )
          }
          return
        }

        const result = await fetchRepoAnalysis(`${parsed.owner}/${parsed.repo}`, {
          bypassCache: options?.bypassCache,
          signal: controller.signal,
          onProgress: handleStageProgress,
        })
        if (requestIdRef.current !== currentId) return

        setProfileAnalysis(null)
        setAnalysis(result)
        setQuery(result.metadata.fullName)
        syncRepoUrlParam(result.metadata.fullName)

        const updatedHistory = saveRecentAudit({
          fullName: result.metadata.fullName,
          score: result.vastu.score,
          verdictTone: result.vastu.verdictTone,
          kind: 'repo',
        })
        setRecentAudits(updatedHistory)

        if (result.fromCache) {
          toast.info(`Loaded ${result.metadata.fullName} from cache`, {
            description: 'Zero GitHub API quota spent.',
          })
        } else if (result.vastu.score >= 80) {
          celebrateVastuCompliant()
          toast.success(
            `${result.metadata.fullName} is Vastu Compliant (${result.vastu.score}/100)`,
          )
        }
      } catch (err) {
        if (requestIdRef.current !== currentId || isAbortError(err)) return
        if (err instanceof GitHubApiError) {
          setError(err)
        } else {
          setError(
            new GitHubApiError(
              'network',
              err instanceof Error
                ? err.message
                : 'Unexpected error while reaching GitHub.',
            ),
          )
        }
      } finally {
        if (requestIdRef.current === currentId) {
          setIsLoading(false)
        }
      }
    },
    [searchMode, selectedTemplate, token],
  )

  const handleRunDeepScan = useCallback(async () => {
    if (!profileAnalysis || isDeepScanning) return
    setIsDeepScanning(true)
    try {
      const deepResult = await fetchDeveloperAnalysis(profileAnalysis.profile.login, {
        bypassCache: true,
        deepCommitScan: true,
        token,
      })
      setProfileAnalysis(deepResult)
      toast.success(`Deep commit scan complete for @${deepResult.profile.login}`, {
        description: `${deepResult.kpis.recentCommits} commits mapped across ${deepResult.kpis.totalLanguages} languages.`,
      })
    } catch (err) {
      toast.error(
        err instanceof GitHubApiError
          ? err.message
          : 'Deep commit scan failed. Try again shortly.',
      )
    } finally {
      setIsDeepScanning(false)
    }
  }, [profileAnalysis, isDeepScanning, token])

  const handleSelectTemplate = useCallback(
    (id: ProfileTemplateId) => {
      setSelectedTemplate(id)
      if (profileAnalysis) {
        syncUserUrlParam(profileAnalysis.profile.login, id)
      }
    },
    [profileAnalysis],
  )

  const handleSaveToken = useCallback((nextToken: string) => {
    saveSessionToken(nextToken)
    setToken(nextToken.trim())
    if (nextToken.trim()) {
      toast.success('Session GitHub token saved (memory/sessionStorage only)')
    } else {
      toast.info('Session GitHub token cleared')
    }
  }, [])

  useEffect(() => {
    if (bootedFromUrlRef.current || typeof window === 'undefined') return
    bootedFromUrlRef.current = true
    const params = new URLSearchParams(window.location.search)
    const userParam = params.get('user')?.trim()
    const repoParam = params.get('repo')?.trim()
    if (userParam) {
      queueMicrotask(() => {
        void runAnalysis(userParam, { modeOverride: 'profile' })
      })
    } else if (repoParam) {
      queueMicrotask(() => {
        void runAnalysis(repoParam, { modeOverride: 'repo' })
      })
    }
  }, [runAnalysis])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        togglePalette()
        return
      }

      const target = e.target as HTMLElement | null
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      if (e.key === 'Escape' && !paletteOpen && !drawerOpen && activeZone) {
        setActiveZone(null)
        return
      }

      if (isTyping || paletteOpen || drawerOpen || (!analysis && !profileAnalysis)) return

      const lower = e.key.toLowerCase()
      if (lower === 'r') {
        e.preventDefault()
        setRoastOpen((open) => !open)
      } else if (e.key === '1') {
        if (profileAnalysis && !analysis) setProfileTab('templates')
        else setActiveTab('map')
      } else if (e.key === '2') {
        if (profileAnalysis && !analysis) setProfileTab('languages')
        else setActiveTab('analytics')
      } else if (e.key === '3') {
        if (profileAnalysis && !analysis) setProfileTab('commits')
        else setActiveTab('explorer')
      } else if (e.key === '4') {
        if (!(profileAnalysis && !analysis)) setActiveTab('card')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [analysis, profileAnalysis, paletteOpen, drawerOpen, activeZone, togglePalette])

  const handleReset = useCallback(() => {
    requestIdRef.current += 1
    abortControllerRef.current?.abort()
    setAnalysis(null)
    setProfileAnalysis(null)
    setError(null)
    setIsLoading(false)
    setQuery('')
    setLastAttempt(null)
    setRoastOpen(false)
    setActiveZone(null)
    setCurrentFolder('')
    setActiveTab('map')
    setProfileTab('templates')
    setDrawerOpen(false)
    setInspectedFile(null)
    syncRepoUrlParam(null)
    syncUserUrlParam(null)
  }, [])

  const handleRetry = useCallback(() => {
    const target = lastAttempt ?? query
    if (target.trim()) {
      void runAnalysis(target, { bypassCache: true })
    }
  }, [lastAttempt, query, runAnalysis])

  const handleInspectFile = useCallback((file: FileEntry) => {
    setInspectedFile(file)
    setDrawerOpen(true)
  }, [])

  const handleInspectFilePath = useCallback(
    (path: string) => {
      if (!analysis) return
      const found = analysis.files.find((f) => f.path === path)
      if (found) {
        setInspectedFile(found)
        setDrawerOpen(true)
      }
    },
    [analysis],
  )

  const handleDrillToFolder = useCallback((folderPath: string) => {
    setCurrentFolder(folderPath)
    setActiveTab('map')
  }, [])

  const handleOpenShareCard = useCallback(() => {
    setActiveTab('card')
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        workspaceTabsRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      })
    }
  }, [])

  const handleCopyShareLink = useCallback(async () => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (profileAnalysis && !analysis) {
      url.searchParams.set('user', profileAnalysis.profile.login)
      url.searchParams.set('template', selectedTemplate)
      url.searchParams.delete('repo')
    } else if (analysis) {
      url.searchParams.set('repo', analysis.metadata.fullName)
      url.searchParams.delete('user')
      url.searchParams.delete('template')
    } else {
      return
    }
    try {
      await navigator.clipboard.writeText(url.toString())
      toast.success('Share link copied')
    } catch {
      toast.error('Clipboard permission unavailable')
    }
  }, [analysis, profileAnalysis, selectedTemplate])

  const normalizedQuery = query.trim().toLowerCase()
  const activePreset =
    PRESETS.find((preset) => preset.toLowerCase() === normalizedQuery) ?? null

  const showTopHeader = isLoading || Boolean(analysis) || Boolean(profileAnalysis)

  return (
    <MotionConfig reducedMotion="user">
      <Toaster
        theme="dark"
        position="bottom-right"
        richColors
        toastOptions={{
          style: {
            background: '#111114',
            border: '1px solid rgba(255, 255, 255, 0.12)',
          },
        }}
      />

      <div className="relative min-h-screen overflow-x-clip bg-[#080808] text-[#FAFAFA]">
        {/* Architectural vertical side rails framing the content column */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-1/2 z-0 hidden w-full max-w-6xl -translate-x-1/2 border-x border-white/[0.06] xl:block"
        />

        <div className="relative z-10 flex min-h-screen flex-col">
          {/* Header */}
          {showTopHeader ? (
            <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#080808]">
              <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-start lg:gap-6">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex w-fit shrink-0 cursor-pointer items-center gap-2.5 pt-1 text-left transition hover:opacity-80"
                >
                  <BrandMark />
                  <span className="font-display text-sm font-bold tracking-tight text-zinc-100">
                    CodeNagri
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <SearchBar
                    value={query}
                    onChange={setQuery}
                    onSubmit={(input, modeOverride) =>
                      void runAnalysis(input, { modeOverride })
                    }
                    isLoading={isLoading}
                    activePreset={activePreset}
                    compact
                    onOpenPalette={openPalette}
                    mode={searchMode}
                    onChangeMode={setSearchMode}
                    hasToken={Boolean(token)}
                    onSaveToken={handleSaveToken}
                  />
                </div>
              </div>
            </header>
          ) : (
            <header className="border-b border-white/[0.08]">
              <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <BrandMark />
                  <span className="font-display text-sm font-bold tracking-tight text-zinc-100">
                    CodeNagri
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void runAnalysis('facebook/react')}
                    className="hidden cursor-pointer text-xs text-zinc-400 transition hover:text-zinc-100 sm:inline"
                  >
                    Live demo
                  </button>
                  <button
                    type="button"
                    onClick={openPalette}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#101013] px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-white/25 hover:text-zinc-100"
                  >
                    <Command className="h-3 w-3" />
                    <span>K</span>
                  </button>
                </div>
              </div>
            </header>
          )}

          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 sm:px-6">
            <AnimatePresence mode="wait">
              {/* Sharp Above-the-Fold Hero + Interactive Preview + 4-Col Zoning Legend */}
              {!analysis && !profileAnalysis && !isLoading && (
                <motion.div
                  key="landing"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-1 flex-col"
                >
                  <section className="pt-10 pb-8 text-center sm:pt-14 sm:pb-10">
                    <h1 className="font-display text-4xl font-black leading-[1.05] tracking-tight text-[#FAFAFA] sm:text-6xl">
                      CodeNagri
                    </h1>

                    <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                      Your repo&apos;s Bengaluru tech-park zoning &amp; Vastu roast — enter an{' '}
                      <span className="font-mono text-zinc-200">@username</span> or{' '}
                      <span className="font-mono text-zinc-200">owner/repo</span>.
                    </p>

                    <div className="mt-6">
                      <SearchBar
                        value={query}
                        onChange={setQuery}
                        onSubmit={(input, modeOverride) =>
                          void runAnalysis(input, { modeOverride })
                        }
                        isLoading={isLoading}
                        activePreset={activePreset}
                        mode={searchMode}
                        onChangeMode={setSearchMode}
                        hasToken={Boolean(token)}
                        onSaveToken={handleSaveToken}
                      />
                    </div>

                    <AnimatePresence>
                      {error && (
                        <motion.div
                          key="landing-error"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="mx-auto mt-5 max-w-xl text-left"
                        >
                          <ErrorBanner
                            error={error}
                            onDismiss={() => setError(null)}
                            onRetry={handleRetry}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {recentAudits.length > 0 && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-600">
                          <Clock className="h-3 w-3" />
                          Recent:
                        </span>
                        {recentAudits.map((item) => (
                          <button
                            key={item.fullName}
                            type="button"
                            onClick={() => {
                              const cleaned = item.fullName.replace(/^@+/, '')
                              setQuery(cleaned)
                              void runAnalysis(cleaned, {
                                modeOverride: item.kind === 'profile' ? 'profile' : 'auto',
                              })
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-zinc-400 transition hover:text-zinc-100"
                          >
                            {item.avatarUrl && (
                              <img
                                src={item.avatarUrl}
                                alt=""
                                className="h-3.5 w-3.5 rounded-full object-cover"
                              />
                            )}
                            <span>{item.fullName}</span>
                            <span className="text-zinc-600">{item.score}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Interactive Architectural Preview */}
                  <ProductPreviewFrame
                    onLaunchRepo={(repo) => {
                      setQuery(repo)
                      void runAnalysis(repo)
                    }}
                  />

                  {/* 4-Column Hairline Zoning Legend */}
                  <LandingShowcase />
                </motion.div>
              )}

              {/* Honest Stage-Driven Loading View */}
              {isLoading && (
                <motion.section
                  key="loading"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-1 flex-col justify-center py-16"
                >
                  <RadarLoader
                    key={loadingKind}
                    repoLabel={lastAttempt}
                    mode={loadingKind}
                    stage={loadingStage}
                  />
                </motion.section>
              )}

              {/* Developer Profile Vastu Studio View */}
              {profileAnalysis && !analysis && !isLoading && (
                <motion.div
                  key={`profile-${profileAnalysis.profile.login}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Suspense fallback={<SectionSkeleton height="h-[620px]" />}>
                    <ProfileWorkspace
                      analysis={profileAnalysis}
                      activeTab={profileTab}
                      onChangeTab={setProfileTab}
                      selectedTemplate={selectedTemplate}
                      onSelectTemplate={handleSelectTemplate}
                      roastOpen={roastOpen}
                      onToggleRoast={() => setRoastOpen((open) => !open)}
                      isDeepScanning={isDeepScanning}
                      onRunDeepScan={() => void handleRunDeepScan()}
                      onCopyShareLink={() => void handleCopyShareLink()}
                      exportTrigger={exportTrigger}
                    />
                  </Suspense>
                </motion.div>
              )}

              {/* Repo Audit Workspace View */}
              {analysis && !isLoading && (
                <motion.div
                  key={analysis.metadata.fullName}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-5 py-7 sm:py-8"
                >
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        key="report-error"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                      >
                        <ErrorBanner
                          error={error}
                          onDismiss={() => setError(null)}
                          onRetry={handleRetry}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Unified Audit Header: Metadata + Score + Stat Ledger + Zone Filters + Top Roast */}
                  <Suspense fallback={<SectionSkeleton height="h-60" />}>
                    <VastuScorePanel
                      metadata={analysis.metadata}
                      vastu={analysis.vastu}
                      totalFiles={analysis.totalFiles}
                      excludedBinaryCount={analysis.excludedBinaryCount}
                      lockfiles={analysis.lockfiles}
                      roastOpen={roastOpen}
                      onToggleRoast={() => setRoastOpen((open) => !open)}
                      onOpenShareCard={handleOpenShareCard}
                      onCopyShareLink={() => void handleCopyShareLink()}
                      onInspectFilePath={handleInspectFilePath}
                      onPinRoast={setFeaturedRoast}
                      activeZone={activeZone}
                      onSelectZone={setActiveZone}
                    />
                  </Suspense>

                  {/* Workspace Tabs (Map | Analytics | Explorer | Share Card) */}
                  <div
                    ref={workspaceTabsRef}
                    className="flex scroll-mt-24 flex-wrap items-center justify-between gap-3"
                  >
                    <div
                      role="tablist"
                      aria-label="Workspace view"
                      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-white/[0.1] bg-[#101013] p-1"
                    >
                      {WORKSPACE_TABS.map(({ id, label, keyHint, icon: Icon }) => {
                        const isActive = activeTab === id
                        return (
                          <button
                            key={id}
                            role="tab"
                            type="button"
                            aria-selected={isActive}
                            onClick={() => setActiveTab(id)}
                            className={`relative inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                              isActive
                                ? 'text-[#080808]'
                                : 'text-zinc-400 hover:text-zinc-100'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="workspace-tab-indicator"
                                transition={{
                                  type: 'spring',
                                  stiffness: 460,
                                  damping: 36,
                                }}
                                className="absolute inset-0 rounded-md bg-[#FAFAFA]"
                              />
                            )}
                            <Icon className="relative z-10 h-3.5 w-3.5" />
                            <span className="relative z-10">{label}</span>
                            {id === 'explorer' && (
                              <span
                                className={`relative z-10 hidden rounded px-1 font-mono text-[10px] sm:inline ${
                                  isActive
                                    ? 'bg-black/10 text-zinc-700'
                                    : 'bg-white/[0.06] text-zinc-500'
                                }`}
                              >
                                {analysis.totalFiles.toLocaleString()}
                              </span>
                            )}
                            <kbd
                              className={`relative z-10 hidden rounded px-1 font-mono text-[10px] md:inline ${
                                isActive
                                  ? 'bg-black/10 text-zinc-700'
                                  : 'bg-white/[0.05] text-zinc-600'
                              }`}
                            >
                              {keyHint}
                            </kbd>
                          </button>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={openPalette}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/[0.1] bg-[#101013] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-white/25 hover:text-zinc-100"
                    >
                      <Command className="h-3.5 w-3.5" />
                      <span>Search files</span>
                      <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                        ⌘K
                      </kbd>
                    </button>
                  </div>

                  {/* Active Workspace View */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                    >
                      <Suspense fallback={<SectionSkeleton height="h-[580px]" />}>
                        {activeTab === 'map' && (
                          <TechParkMap
                            analysis={analysis}
                            currentFolder={currentFolder}
                            onChangeFolder={setCurrentFolder}
                            activeZone={activeZone}
                            onSelectZone={setActiveZone}
                            onInspectFile={handleInspectFile}
                          />
                        )}
                        {activeTab === 'analytics' && (
                          <AnalyticsPanel
                            analysis={analysis}
                            activeZone={activeZone}
                            onSelectZone={setActiveZone}
                            onInspectFile={handleInspectFile}
                          />
                        )}
                        {activeTab === 'explorer' && (
                          <FileExplorer
                            analysis={analysis}
                            activeZone={activeZone}
                            onSelectZone={setActiveZone}
                            onInspectFile={handleInspectFile}
                          />
                        )}
                        {activeTab === 'card' && (
                          <ReportCard
                            key={analysis.metadata.fullName}
                            analysis={analysis}
                            featuredRoast={featuredRoast}
                            onCopyShareLink={() => void handleCopyShareLink()}
                          />
                        )}
                      </Suspense>
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Quiet Minimal Footer */}
          <footer className="mt-auto border-t border-white/[0.08]">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
              <div className="flex items-center gap-2">
                <BrandMark />
                <span className="font-display font-bold text-zinc-300">CodeNagri</span>
                <span className="text-zinc-600">·</span>
                <span>Client-side · Public GitHub REST API</span>
              </div>
              <span className="font-mono text-[11px] text-zinc-600">
                Press ⌘K to search files &amp; actions
              </span>
            </div>
          </footer>
        </div>

        {inspectedFile && (
          <Suspense fallback={null}>
            <FileInspectorDrawer
              file={inspectedFile}
              analysis={analysis}
              open={drawerOpen}
              onOpenChange={setDrawerOpen}
              onDrillToFolder={handleDrillToFolder}
            />
          </Suspense>
        )}

        {paletteMounted && (
          <Suspense fallback={null}>
            <CommandPalette
              open={paletteOpen}
              onOpenChange={setPaletteOpen}
              analysis={analysis}
              profileAnalysis={profileAnalysis}
              recentAudits={recentAudits}
              roastOpen={roastOpen}
              onSelectRepo={(repo) => {
                const cleaned = repo.replace(/^@+/, '')
                setQuery(cleaned)
                void runAnalysis(cleaned, { modeOverride: 'auto' })
              }}
              onSelectFile={handleInspectFile}
              onSwitchTab={setActiveTab}
              onSwitchProfileTab={setProfileTab}
              onSelectTemplate={handleSelectTemplate}
              onExportProfileCard={() => {
                setProfileTab('templates')
                setExportTrigger((n) => n + 1)
              }}
              onRunDeepScan={() => void handleRunDeepScan()}
              onToggleRoast={() => setRoastOpen((open) => !open)}
              onCopyShareLink={() => void handleCopyShareLink()}
              onClearZoneFilter={() => setActiveZone(null)}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  )
}
