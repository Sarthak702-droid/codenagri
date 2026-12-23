import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import NumberFlow from '@number-flow/react'
import {
  BarChart3,
  Clock,
  Command,
  ExternalLink,
  FileCode2,
  FileX2,
  GitBranch,
  Link2,
  Lock,
  Map as MapIcon,
  Star,
  Table2,
} from 'lucide-react'
import type {
  FileEntry,
  RecentAudit,
  RepoAnalysis,
  WorkspaceTab,
  ZoneId,
} from './types/repo'
import { GitHubApiError, fetchRepoAnalysis, isAbortError } from './lib/github'
import { formatStarCount } from './lib/zones'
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

const VastuScorePanel = lazy(loadVastuScorePanel)
const TechParkMap = lazy(loadTechParkMap)
const AnalyticsPanel = lazy(loadAnalyticsPanel)
const FileExplorer = lazy(loadFileExplorer)
const ReportCard = lazy(loadReportCard)
const FileInspectorDrawer = lazy(loadFileInspectorDrawer)
const CommandPalette = lazy(loadCommandPalette)

function SectionSkeleton({ height = 'h-48' }: { height?: string }) {
  return (
    <div
      className={`${height} w-full animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]`}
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
]

function syncRepoUrlParam(repoFullName: string | null): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (repoFullName) {
    url.searchParams.set('repo', repoFullName)
  } else {
    url.searchParams.delete('repo')
  }
  window.history.replaceState({}, '', url.toString())
}

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="grid h-6 w-6 grid-cols-2 grid-rows-2 gap-[2px] rounded-[5px] border border-white/[0.12] bg-[#141418] p-[3px]"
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
    return new URLSearchParams(window.location.search).get('repo')?.trim() ?? ''
  })
  const [lastAttempt, setLastAttempt] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<GitHubApiError | null>(null)
  const [roastOpen, setRoastOpen] = useState(false)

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
      options?: { bypassCache?: boolean; targetTab?: WorkspaceTab },
    ) => {
      const trimmed = rawInput.trim()
      if (!trimmed) {
        setError(
          new GitHubApiError(
            'invalid_input',
            'Enter a GitHub repo like owner/repo or paste its full URL.',
          ),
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
      setIsLoading(true)
      setRoastOpen(false)
      setActiveZone(null)
      setCurrentFolder('')
      setDrawerOpen(false)
      if (typeof window !== 'undefined' && window.scrollY > 80) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      if (options?.targetTab) {
        setActiveTab(options.targetTab)
      }

      try {
        const result = await fetchRepoAnalysis(trimmed, {
          bypassCache: options?.bypassCache,
          signal: controller.signal,
        })
        if (requestIdRef.current !== currentId) return

        setAnalysis(result)
        setQuery(result.metadata.fullName)
        syncRepoUrlParam(result.metadata.fullName)

        const updatedHistory = saveRecentAudit({
          fullName: result.metadata.fullName,
          score: result.vastu.score,
          verdictTone: result.vastu.verdictTone,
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
    [],
  )

  useEffect(() => {
    if (bootedFromUrlRef.current || typeof window === 'undefined') return
    bootedFromUrlRef.current = true
    const repoParam = new URLSearchParams(window.location.search).get('repo')?.trim()
    if (repoParam) {
      queueMicrotask(() => {
        void runAnalysis(repoParam)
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

      if (isTyping || paletteOpen || drawerOpen || !analysis) return

      const lower = e.key.toLowerCase()
      if (lower === 'r') {
        e.preventDefault()
        setRoastOpen((open) => !open)
      } else if (e.key === '1') {
        setActiveTab('map')
      } else if (e.key === '2') {
        setActiveTab('analytics')
      } else if (e.key === '3') {
        setActiveTab('explorer')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [analysis, paletteOpen, drawerOpen, activeZone, togglePalette])

  const handleReset = useCallback(() => {
    requestIdRef.current += 1
    abortControllerRef.current?.abort()
    setAnalysis(null)
    setError(null)
    setIsLoading(false)
    setQuery('')
    setLastAttempt(null)
    setRoastOpen(false)
    setActiveZone(null)
    setCurrentFolder('')
    setActiveTab('map')
    setDrawerOpen(false)
    setInspectedFile(null)
    syncRepoUrlParam(null)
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

  const handleDrillToFolder = useCallback((folderPath: string) => {
    setCurrentFolder(folderPath)
    setActiveTab('map')
  }, [])

  const handleCopyShareLink = useCallback(async () => {
    if (!analysis || typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.set('repo', analysis.metadata.fullName)
    try {
      await navigator.clipboard.writeText(url.toString())
      toast.success('Share link copied')
    } catch {
      toast.error('Clipboard permission unavailable')
    }
  }, [analysis])

  const normalizedQuery = query.trim().toLowerCase()
  const activePreset =
    PRESETS.find((preset) => preset.toLowerCase() === normalizedQuery) ?? null

  const showTopHeader = isLoading || Boolean(analysis)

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

      <div className="relative min-h-screen overflow-x-clip bg-[#09090B] text-[#FAFAFA]">
        {/* Quiet top matte vignette (single restrained light source) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[520px]"
          style={{
            background:
              'radial-gradient(ellipse 65% 50% at 50% -8%, rgba(255,255,255,0.065), transparent 70%)',
          }}
        />

        {/* Architectural vertical side rails framing the content column */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-1/2 z-0 hidden w-full max-w-6xl -translate-x-1/2 border-x border-white/[0.05] xl:block"
        />

        <div className="relative z-10 flex min-h-screen flex-col">
          {/* Header */}
          {showTopHeader ? (
            <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-md">
              <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:gap-6">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex w-fit shrink-0 cursor-pointer items-center gap-2.5 text-left transition hover:opacity-80"
                >
                  <BrandMark />
                  <span className="text-sm font-semibold tracking-tight text-zinc-100">
                    CodeNagri
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <SearchBar
                    value={query}
                    onChange={setQuery}
                    onSubmit={(input) => void runAnalysis(input)}
                    isLoading={isLoading}
                    activePreset={activePreset}
                    compact
                    onOpenPalette={openPalette}
                  />
                </div>
              </div>
            </header>
          ) : (
            <header className="border-b border-white/[0.06]">
              <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <BrandMark />
                  <span className="text-sm font-semibold tracking-tight text-zinc-100">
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
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.1] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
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
              {/* Calm Editorial Landing Page */}
              {!analysis && !isLoading && (
                <motion.div
                  key="landing"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-1 flex-col"
                >
                  {/* Centered Editorial Hero */}
                  <section className="pt-16 pb-12 text-center sm:pt-24 sm:pb-14">
                    <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-[#FAFAFA] sm:text-6xl">
                      CodeNagri
                    </h1>

                    <p className="mt-3 text-lg font-normal tracking-[-0.015em] text-zinc-300 sm:text-xl">
                      Your repo&apos;s Vastu &amp; tech-park report.
                    </p>

                    <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-500">
                      Paste any public GitHub repository to map file bloat,
                      folder nesting depth, and get a deterministic architecture
                      score. Zero login, zero backend.
                    </p>

                    <div className="mt-8">
                      <SearchBar
                        value={query}
                        onChange={setQuery}
                        onSubmit={(input) => void runAnalysis(input)}
                        isLoading={isLoading}
                        activePreset={activePreset}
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
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-600">
                          <Clock className="h-3 w-3" />
                          Recent:
                        </span>
                        {recentAudits.map((item) => (
                          <button
                            key={item.fullName}
                            type="button"
                            onClick={() => {
                              setQuery(item.fullName)
                              void runAnalysis(item.fullName)
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-zinc-400 transition hover:text-zinc-100"
                          >
                            <span>{item.fullName}</span>
                            <span className="text-zinc-600">{item.score}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Full-Width Interactive Framed Product Preview */}
                  <ProductPreviewFrame
                    onLaunchRepo={(repo) => {
                      setQuery(repo)
                      void runAnalysis(repo)
                    }}
                  />

                  {/* Editorial Hairline Zoning Index + 2-Row Feature Ledger */}
                  <LandingShowcase
                    onLaunchDemo={(repo, tab) => {
                      setQuery(repo)
                      void runAnalysis(repo, { targetTab: tab })
                    }}
                    onOpenPalette={openPalette}
                  />
                </motion.div>
              )}

              {/* Loading View */}
              {isLoading && (
                <motion.section
                  key="loading"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-1 flex-col justify-center py-16"
                >
                  <RadarLoader repoLabel={lastAttempt} />
                </motion.section>
              )}

              {/* Report View */}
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

                  {/* Repo Metadata Bar */}
                  <section
                    aria-label="Repository Metadata"
                    className="glass-panel rounded-2xl p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={analysis.metadata.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group inline-flex items-center gap-1.5 text-lg font-semibold tracking-tight text-zinc-100 transition hover:text-white sm:text-xl"
                          >
                            <span>{analysis.metadata.fullName}</span>
                            <ExternalLink className="h-3.5 w-3.5 text-zinc-500 transition group-hover:text-zinc-200" />
                          </a>

                          <span
                            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-xs text-zinc-300"
                            title={`${analysis.metadata.stars.toLocaleString()} stars`}
                          >
                            <Star className="h-3 w-3 text-amber-400" />
                            {formatStarCount(analysis.metadata.stars)}
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-xs text-zinc-400">
                            <GitBranch className="h-3 w-3 text-zinc-500" />
                            {analysis.metadata.defaultBranch}
                          </span>

                          <button
                            type="button"
                            onClick={() => void handleCopyShareLink()}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
                          >
                            <Link2 className="h-3 w-3" />
                            Share
                          </button>
                        </div>

                        {analysis.metadata.description && (
                          <p className="max-w-3xl text-sm text-zinc-400">
                            {analysis.metadata.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-zinc-400">
                          <FileCode2 className="h-3.5 w-3.5 text-zinc-500" />
                          <NumberFlow
                            value={analysis.totalFiles}
                            className="font-mono font-medium text-zinc-200"
                          />
                          <span>files</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-zinc-400">
                          <FileX2 className="h-3.5 w-3.5 text-zinc-500" />
                          <NumberFlow
                            value={analysis.excludedBinaryCount}
                            className="font-mono font-medium text-zinc-200"
                          />
                          <span>skipped</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-zinc-400">
                          <Lock className="h-3.5 w-3.5 text-zinc-500" />
                          <NumberFlow
                            value={analysis.lockfiles.length}
                            className="font-mono font-medium text-zinc-200"
                          />
                          <span>
                            {analysis.lockfiles.length === 1
                              ? 'lockfile'
                              : 'lockfiles'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Vastu Score & Interactive Zone Spotlight */}
                  <Suspense fallback={<SectionSkeleton height="h-52" />}>
                    <VastuScorePanel
                      vastu={analysis.vastu}
                      totalFiles={analysis.totalFiles}
                      lockfiles={analysis.lockfiles}
                      roastOpen={roastOpen}
                      onToggleRoast={() => setRoastOpen((open) => !open)}
                      activeZone={activeZone}
                      onSelectZone={setActiveZone}
                    />
                  </Suspense>

                  {/* Workspace Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="Workspace view"
                      className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#101013] p-1"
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
                            className={`relative inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                              isActive
                                ? 'text-[#09090B]'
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
                                className="absolute inset-0 rounded-lg bg-[#FAFAFA]"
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
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.08] bg-[#101013] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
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
                      </Suspense>
                    </motion.div>
                  </AnimatePresence>

                  <Suspense fallback={<SectionSkeleton height="h-72" />}>
                    <ReportCard
                      analysis={analysis}
                      onCopyShareLink={() => void handleCopyShareLink()}
                    />
                  </Suspense>
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Quiet Minimal Footer */}
          <footer className="mt-auto border-t border-white/[0.06]">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
              <div className="flex items-center gap-2">
                <BrandMark />
                <span className="font-medium text-zinc-300">CodeNagri</span>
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
              recentAudits={recentAudits}
              roastOpen={roastOpen}
              onSelectRepo={(repo) => {
                setQuery(repo)
                void runAnalysis(repo)
              }}
              onSelectFile={handleInspectFile}
              onSwitchTab={setActiveTab}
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
