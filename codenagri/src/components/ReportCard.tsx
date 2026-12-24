import { useEffect, useMemo, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { toast } from 'sonner'
import {
  AlertCircle,
  Check,
  Download,
  Link2,
  Loader2,
  RotateCw,
  Share2,
} from 'lucide-react'
import { ZONE_META, ZONE_ORDER, formatStarCount } from '../lib/zones'
import { buildInitialsSvgDataUrl, resolveBestAvatarSrc } from '../lib/avatar'
import { celebrateCardExport } from '../lib/celebrate'
import type { FileEntry, RepoAnalysis, ZoneId } from '../types/repo'
import { SpotlightCard } from './SpotlightCard'

interface ReportCardProps {
  analysis: RepoAnalysis
  featuredRoast?: string | null
  onCopyShareLink: () => void
}

type ExportStatus = 'idle' | 'sharing' | 'exporting' | 'downloaded' | 'error'
type StoryTemplateId = 'acid' | 'emerald' | 'signal'

const CARD_WIDTH = 420
const CARD_HEIGHT = 746
const MATRIX_COLS = 28
const MATRIX_ROWS = 5
const MATRIX_TOTAL = MATRIX_COLS * MATRIX_ROWS

const TEMPLATE_OPTIONS: ReadonlyArray<{
  id: StoryTemplateId
  label: string
  swatch: string
}> = [
  { id: 'acid', label: 'Acid Lime', swatch: '#D4FF00' },
  { id: 'emerald', label: 'Emerald Bento', swatch: '#10B981' },
  { id: 'signal', label: 'Signal Orange', swatch: '#FF5500' },
]

function getBrandHost(): string {
  if (typeof window === 'undefined') return 'codenagri.vercel.app'
  const host = window.location.host
  if (!host || host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
    return 'codenagri.vercel.app'
  }
  return host
}

function buildFileMatrix(files: FileEntry[]): Array<ZoneId | null> {
  if (files.length === 0) {
    return Array.from({ length: MATRIX_TOTAL }, () => null)
  }

  const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path))
  if (sorted.length >= MATRIX_TOTAL) {
    return Array.from({ length: MATRIX_TOTAL }, (_, i) => {
      const idx = Math.min(
        sorted.length - 1,
        Math.floor((i * sorted.length) / MATRIX_TOTAL),
      )
      return sorted[idx].zone
    })
  }

  const cells: Array<ZoneId | null> = Array.from(
    { length: MATRIX_TOTAL },
    () => null,
  )
  for (let i = 0; i < sorted.length; i += 1) {
    const slot = Math.min(
      MATRIX_TOTAL - 1,
      Math.floor((i * MATRIX_TOTAL) / sorted.length),
    )
    cells[slot] = sorted[i].zone
  }
  return cells
}

function buildDepthSparkline(files: FileEntry[]): number[] {
  const buckets = Array.from({ length: 10 }, () => 0)
  for (const file of files) {
    const idx = Math.max(0, Math.min(9, file.depth))
    buckets[idx] += 1
  }
  const max = Math.max(1, ...buckets)
  return buckets.map((count) =>
    count === 0 ? 10 : Math.max(18, Math.round((count / max) * 100)),
  )
}

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header?.match(/data:(.*?);/)
  const mime = mimeMatch?.[1] || 'image/png'
  const binary = atob(base64 ?? '')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new File([bytes], filename, { type: mime })
}

export function ReportCard({
  analysis,
  featuredRoast = null,
  onCopyShareLink,
}: ReportCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const stageWrapRef = useRef<HTMLDivElement | null>(null)
  const resetTimerRef = useRef<number | null>(null)

  const [status, setStatus] = useState<ExportStatus>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [template, setTemplate] = useState<StoryTemplateId>('acid')
  const roastResetKey = `${analysis.metadata.fullName}:${featuredRoast ?? ''}`
  const [roastState, setRoastState] = useState<{ key: string; idx: number }>({
    key: roastResetKey,
    idx: 0,
  })
  const [avatarStep, setAvatarStep] = useState<0 | 1 | 2>(0)
  const [scale, setScale] = useState(1)

  const roasts = useMemo(() => {
    const list: string[] = []
    if (featuredRoast) list.push(featuredRoast)
    for (const r of analysis.vastu.roasts) {
      if (r && !list.includes(r)) list.push(r)
    }
    if (list.length === 0) {
      list.push(
        'Balanced plots, calm corridors, and minimal traffic at peak hours.',
      )
    }
    return list
  }, [analysis.vastu.roasts, featuredRoast])

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  // Measure available width so 420x746 scales down cleanly on <460px screens without altering export dimensions
  useEffect(() => {
    const el = stageWrapRef.current
    if (!el) return

    const updateScale = () => {
      const available = el.clientWidth
      if (available > 0) {
        setScale(Math.min(1, available / CARD_WIDTH))
      }
    }

    updateScale()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale)
      return () => window.removeEventListener('resize', updateScale)
    }

    const observer = new ResizeObserver(updateScale)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const matrix = useMemo(() => buildFileMatrix(analysis.files), [analysis.files])
  const depthBars = useMemo(
    () => buildDepthSparkline(analysis.files),
    [analysis.files],
  )
  const brandHost = useMemo(() => getBrandHost(), [])

  const rawRoastIdx = roastState.key === roastResetKey ? roastState.idx : 0
  const safeRoastIdx = rawRoastIdx % roasts.length
  const activeRoast = roasts[safeRoastIdx]
  const totalFiles = Math.max(1, analysis.totalFiles)
  const hasStars = analysis.metadata.stars > 0
  const litDepthDots = Math.max(1, Math.min(7, analysis.vastu.maxDepth))

  const avatarSrc =
    avatarStep === 0
      ? resolveBestAvatarSrc(
          analysis.metadata.ownerAvatarDataUrl,
          analysis.metadata.ownerAvatarUrl,
          analysis.metadata.owner,
        )
      : avatarStep === 1 && analysis.metadata.ownerAvatarUrl
        ? analysis.metadata.ownerAvatarUrl
        : buildInitialsSvgDataUrl(analysis.metadata.owner)

  const outerBg = template === 'signal' ? '#0A0A0A' : '#080808'
  const filename = `${analysis.metadata.owner}-${analysis.metadata.repo}-${template}-story.png`

  const renderPngDataUrl = async (): Promise<string> => {
    if (!cardRef.current) {
      throw new Error('Card element unavailable')
    }
    return toPng(cardRef.current, {
      pixelRatio: 3,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      backgroundColor: outerBg,
      cacheBust: true,
      style: {
        transform: 'none',
        margin: '0',
      },
    })
  }

  const triggerDownload = (dataUrl: string) => {
    const link = document.createElement('a')
    link.download = filename
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleDownload = async () => {
    if (!cardRef.current || status === 'exporting' || status === 'sharing') {
      return
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }

    setStatus('exporting')
    setErrorMsg(null)

    try {
      const dataUrl = await renderPngDataUrl()
      triggerDownload(dataUrl)
      setStatus('downloaded')
      celebrateCardExport()
      toast.success(`Saved ${filename} (1260×2238)`)
      resetTimerRef.current = window.setTimeout(() => setStatus('idle'), 2400)
    } catch {
      setStatus('error')
      setErrorMsg(
        'Could not generate the 9:16 PNG story card in this browser. Please try again.',
      )
      toast.error('Failed to export PNG story card')
    }
  }

  const handleNativeShare = async () => {
    if (!cardRef.current || status === 'exporting' || status === 'sharing') {
      return
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }

    setStatus('sharing')
    setErrorMsg(null)

    try {
      const dataUrl = await renderPngDataUrl()
      const pngFile = dataUrlToFile(dataUrl, filename)
      const shareData: ShareData = {
        files: [pngFile],
        title: `${analysis.metadata.fullName} — CodeNagri Vastu Audit`,
        text: `${analysis.metadata.fullName} scored ${analysis.vastu.score}/100 (${analysis.vastu.verdict}) on CodeNagri`,
      }

      const canShareFiles =
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        typeof navigator.share === 'function' &&
        navigator.canShare({ files: [pngFile] })

      if (canShareFiles) {
        try {
          await navigator.share(shareData)
          setStatus('downloaded')
          celebrateCardExport()
          toast.success('Shared 9:16 Story Card')
          resetTimerRef.current = window.setTimeout(
            () => setStatus('idle'),
            2400,
          )
          return
        } catch (shareErr) {
          if (
            shareErr instanceof Error &&
            shareErr.name === 'AbortError'
          ) {
            setStatus('idle')
            return
          }
          // Fall through to download fallback
        }
      }

      triggerDownload(dataUrl)
      setStatus('downloaded')
      celebrateCardExport()
      toast.success('Downloaded 9:16 Story PNG — ready for WhatsApp Status or IG Story')
      resetTimerRef.current = window.setTimeout(() => setStatus('idle'), 2400)
    } catch {
      setStatus('error')
      setErrorMsg(
        'Could not prepare the 9:16 PNG for sharing. Try Download PNG instead.',
      )
      toast.error('Failed to prepare Story Card')
    }
  }

  return (
    <SpotlightCard className="rounded-xl p-5 sm:p-6">
      {/* Toolbar */}
      <div className="mb-5 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-center">
        <div>
          <h2 className="font-display text-base font-extrabold tracking-tight text-zinc-100 sm:text-lg">
            9:16 Story Card
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Fixed 420×746 poster · exports crisp 1260×2238 PNG for WhatsApp Status, Instagram Story &amp; X.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Template Switcher */}
          <div
            role="group"
            aria-label="Story card template"
            className="inline-flex items-center rounded-md border border-white/[0.12] bg-[#080808] p-0.5"
          >
            {TEMPLATE_OPTIONS.map((tpl) => {
              const active = template === tpl.id
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-white/[0.14] text-zinc-50'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{ backgroundColor: tpl.swatch }}
                  />
                  <span>{tpl.label}</span>
                </button>
              )
            })}
          </div>

          {/* Roast Cycler */}
          <button
            type="button"
            onClick={() => setRoastState((prev) => ({ key: roastResetKey, idx: ((prev.key === roastResetKey ? prev.idx : 0) + 1) % roasts.length }))}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#0B0B0E] px-3 py-1.5 font-mono text-xs text-zinc-200 transition hover:border-white/25 hover:text-white"
            title="Cycle architecture roast shown on the card"
          >
            <RotateCw className="h-3.5 w-3.5 text-zinc-400" />
            <span>
              Roast {safeRoastIdx + 1}/{roasts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onCopyShareLink}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.12] bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
          >
            <Link2 className="h-3.5 w-3.5 text-zinc-400" />
            <span>Copy Link</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={status === 'exporting' || status === 'sharing'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.16] bg-[#16161B] px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-white/30 hover:bg-[#1E1E24] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === 'exporting' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Exporting…</span>
              </>
            ) : status === 'downloaded' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            disabled={status === 'exporting' || status === 'sharing'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#D4FF00] px-3.5 py-1.5 text-xs font-bold text-[#080808] transition hover:bg-[#c5ee00] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === 'sharing' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Preparing…</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Share to Story / Status</span>
              </>
            )}
          </button>
        </div>
      </div>

      {status === 'error' && errorMsg && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Responsive Preview Stage (Visual scale on <460px, fixed 420x746 export node) */}
      <div ref={stageWrapRef} className="w-full py-1">
        <div
          className="mx-auto overflow-hidden"
          style={{
            width: Math.round(CARD_WIDTH * scale),
            height: Math.round(CARD_HEIGHT * scale),
          }}
        >
          <div
            style={{
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
              transform: scale < 1 ? `scale(${scale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            {/* ── EXPORTABLE 420×746 STORY NODE ── */}
            <div
              ref={cardRef}
              style={{
                width: CARD_WIDTH,
                height: CARD_HEIGHT,
                backgroundColor: outerBg,
                fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
              }}
              className="relative flex flex-col justify-between overflow-hidden p-5 text-[#FAFAFA]"
            >
              {/* ══════════════ TEMPLATE 1: ACID LIME ══════════════ */}
              {template === 'acid' && (
                <>
                  {/* Top Masthead */}
                  <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={avatarSrc}
                        alt={analysis.metadata.owner}
                        onError={() =>
                          setAvatarStep((p) => (p < 2 ? ((p + 1) as 1 | 2) : 2))
                        }
                        className="h-9 w-9 shrink-0 rounded-[4px] border border-[#D4FF00] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[13px] font-semibold text-white">
                          {analysis.metadata.fullName}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400">
                          {analysis.metadata.defaultBranch}
                          {hasStars ? ` · ★ ${formatStarCount(analysis.metadata.stars)}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 border border-[#D4FF00] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#D4FF00]">
                      VASTU AUDIT
                    </span>
                  </div>

                  {/* Acid Lime Hero Score Block */}
                  <div className="border border-white/15 bg-[#0E0E0E] p-4">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                          Architecture Score
                        </p>
                        <div className="mt-1 flex items-baseline gap-1.5">
                          <span
                            className="font-display text-6xl font-black leading-none tracking-tight text-[#D4FF00]"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {analysis.vastu.score}
                          </span>
                          <span className="font-mono text-sm font-semibold text-zinc-500">
                            /100
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-block whitespace-nowrap bg-[#D4FF00] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#080808]">
                          {analysis.vastu.verdict}
                        </span>
                        <p className="mt-2 font-mono text-[10px] text-zinc-400 tabular-nums">
                          {analysis.totalFiles.toLocaleString()} files · {analysis.vastu.avgSizeKb.toFixed(1)} KB avg
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Alternating Filled / Outlined 2×2 Zone Bento Tiles */}
                  <div className="grid grid-cols-2 gap-2">
                    {ZONE_ORDER.map((zoneId, idx) => {
                      const meta = ZONE_META[zoneId]
                      const count = analysis.vastu.zoneCounts[zoneId]
                      const pct = Math.round((count / totalFiles) * 100)
                      const isFilled = idx === 0 || idx === 3
                      const isOutlinedLime = idx === 1

                      return (
                        <div
                          key={zoneId}
                          style={{
                            backgroundColor: isFilled ? '#D4FF00' : '#0E0E0E',
                            borderColor: isFilled
                              ? '#D4FF00'
                              : isOutlinedLime
                                ? '#D4FF00'
                                : 'rgba(255,255,255,0.28)',
                            color: isFilled ? '#080808' : '#FAFAFA',
                          }}
                          className="flex flex-col justify-between border p-3"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="whitespace-nowrap font-mono text-[10px] font-bold uppercase tracking-[0.06em]">
                              {meta.shortLabel}
                            </span>
                            <span
                              className="font-mono text-[10px] font-semibold"
                              style={{
                                color: isFilled ? '#080808' : '#D4FF00',
                              }}
                            >
                              {pct}%
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-baseline justify-between gap-2">
                            <span
                              className="font-display text-2xl font-extrabold leading-none"
                              style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                              {count.toLocaleString()}
                            </span>
                            <span
                              className="font-mono text-[9px] uppercase"
                              style={{
                                color: isFilled
                                  ? 'rgba(8,8,8,0.72)'
                                  : '#A1A1AA',
                              }}
                            >
                              {meta.rule}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Mandatory Full-Width VASTU ROAST Block */}
                  <div className="border border-[#D4FF00] bg-[#0D0E08] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="bg-[#D4FF00] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-[0.14em] text-[#080808]">
                        VASTU ROAST
                      </span>
                      <span className="font-mono text-[9px] text-zinc-400">
                        DEPTH {analysis.vastu.maxDepth} · {analysis.vastu.bloatedCount} BLOATED
                      </span>
                    </div>
                    <p className="mt-2.5 line-clamp-4 text-[12.5px] font-medium leading-[1.48] text-zinc-100">
                      &ldquo;{activeRoast}&rdquo;
                    </p>
                  </div>

                  {/* Deterministic 28×5 Codebase Dot Matrix */}
                  <div className="border border-white/15 bg-[#0C0C0C] p-3">
                    <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400">
                      <span>Codebase Footprint (28×5)</span>
                      <span>{analysis.totalFiles.toLocaleString()} source plots</span>
                    </div>
                    <div
                      className="grid gap-[3px]"
                      style={{
                        gridTemplateColumns: `repeat(${MATRIX_COLS}, minmax(0, 1fr))`,
                      }}
                    >
                      {matrix.map((zoneId, i) => {
                        const color =
                          zoneId === null
                            ? '#1E1E22'
                            : zoneId === 'loft'
                              ? '#D4FF00'
                              : zoneId === 'corporate'
                                ? '#A3C400'
                                : zoneId === 'traffic'
                                  ? '#FF4D4D'
                                  : '#52525B'
                        return (
                          <span
                            key={i}
                            className="aspect-square w-full rounded-[1px]"
                            style={{ backgroundColor: color }}
                          />
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* ══════════════ TEMPLATE 2: EMERALD BENTO ══════════════ */}
              {template === 'emerald' && (
                <>
                  {/* Top Masthead */}
                  <div className="flex items-center justify-between gap-3 border-b border-emerald-500/25 pb-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={avatarSrc}
                        alt={analysis.metadata.owner}
                        onError={() =>
                          setAvatarStep((p) => (p < 2 ? ((p + 1) as 1 | 2) : 2))
                        }
                        className="h-9 w-9 shrink-0 rounded-md border border-emerald-500/50 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[13px] font-semibold text-white">
                          {analysis.metadata.fullName}
                        </p>
                        <p className="font-mono text-[10px] text-emerald-300/80">
                          {analysis.metadata.defaultBranch}
                          {hasStars ? ` · ★ ${formatStarCount(analysis.metadata.stars)}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-[3px] border border-emerald-500/40 bg-[#0A261B] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
                      {analysis.vastu.verdict}
                    </span>
                  </div>

                  {/* Top Bento Pair: Vastu Score + Sparkline & Max Depth + 7-Dot Bar */}
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-7 flex flex-col justify-between rounded-md border border-emerald-500/45 bg-[#071D14] p-3.5">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-300/80">
                          Vastu Score
                        </span>
                        <span className="font-mono text-[10px] text-emerald-400">
                          d0→d9
                        </span>
                      </div>
                      <div className="my-2 flex items-baseline gap-1">
                        <span
                          className="font-display text-5xl font-black leading-none text-emerald-300"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {analysis.vastu.score}
                        </span>
                        <span className="font-mono text-xs text-emerald-500">
                          /100
                        </span>
                      </div>
                      {/* 10-bar depth sparkline */}
                      <div className="flex h-7 items-end gap-1">
                        {depthBars.map((pct, i) => (
                          <div
                            key={i}
                            className="flex-1 rounded-t-[1px]"
                            style={{
                              height: `${pct}%`,
                              backgroundColor: i >= 5 ? '#065F46' : '#10B981',
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="col-span-5 flex flex-col justify-between rounded-md border border-emerald-500/30 bg-[#0B261B] p-3.5">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-300/80">
                        Max Depth
                      </span>
                      <div className="my-2 flex items-baseline gap-1">
                        <span
                          className="font-display text-4xl font-extrabold leading-none text-white"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {analysis.vastu.maxDepth}
                        </span>
                        <span className="font-mono text-[10px] text-emerald-300/80">
                          levels
                        </span>
                      </div>
                      {/* 7-dot depth bar */}
                      <div className="flex items-center gap-1.5 pt-1">
                        {Array.from({ length: 7 }, (_, idx) => (
                          <span
                            key={idx}
                            className="h-2.5 flex-1 rounded-[2px]"
                            style={{
                              backgroundColor:
                                idx < litDepthDots ? '#34D399' : '#123628',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 3-Column Stat Row */}
                  <div className="grid grid-cols-3 divide-x divide-emerald-500/20 rounded-md border border-emerald-500/25 bg-[#0A1712]">
                    <div className="p-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                        Files
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                        {analysis.totalFiles.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                        Avg Size
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                        {analysis.vastu.avgSizeKb.toFixed(1)} KB
                      </p>
                    </div>
                    <div className="p-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                        Bloated
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                        {analysis.vastu.bloatedCount}
                      </p>
                    </div>
                  </div>

                  {/* Proportional Zones Stacked Bar */}
                  <div className="rounded-md border border-emerald-500/25 bg-[#08130E] p-3">
                    <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-300/80">
                      <span>Zones Breakdown</span>
                      <span>100% mapped</span>
                    </div>
                    <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-[2px] bg-[#0F241B]">
                      {ZONE_ORDER.map((zoneId) => {
                        const count = analysis.vastu.zoneCounts[zoneId]
                        if (count === 0) return null
                        const pct = (count / totalFiles) * 100
                        const shade =
                          zoneId === 'loft'
                            ? '#34D399'
                            : zoneId === 'corporate'
                              ? '#10B981'
                              : zoneId === 'traffic'
                                ? '#F59E0B'
                                : '#115E46'
                        return (
                          <div
                            key={zoneId}
                            style={{ width: `${pct}%`, backgroundColor: shade }}
                          />
                        )
                      })}
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10px]">
                      {ZONE_ORDER.map((zoneId) => {
                        const meta = ZONE_META[zoneId]
                        const count = analysis.vastu.zoneCounts[zoneId]
                        const pct = Math.round((count / totalFiles) * 100)
                        const shade =
                          zoneId === 'loft'
                            ? '#34D399'
                            : zoneId === 'corporate'
                              ? '#10B981'
                              : zoneId === 'traffic'
                                ? '#F59E0B'
                                : '#115E46'
                        return (
                          <div
                            key={zoneId}
                            className="flex items-center justify-between text-zinc-300"
                          >
                            <span className="flex items-center gap-1.5 whitespace-nowrap">
                              <span
                                className="h-2 w-2 rounded-[1px]"
                                style={{ backgroundColor: shade }}
                              />
                              <span>{meta.shortLabel}</span>
                            </span>
                            <span className="text-zinc-400 tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* White-Bordered ROAST Block */}
                  <div className="rounded-md border border-white/85 bg-[#0B0B0B] p-3.5">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                      ROAST
                    </span>
                    <p className="mt-1.5 line-clamp-3 text-[12.5px] font-medium leading-[1.45] text-zinc-100">
                      &ldquo;{activeRoast}&rdquo;
                    </p>
                  </div>

                  {/* Emerald 28×5 Dot Matrix */}
                  <div className="rounded-md border border-emerald-500/20 bg-[#07110D] p-3">
                    <div
                      className="grid gap-[3px]"
                      style={{
                        gridTemplateColumns: `repeat(${MATRIX_COLS}, minmax(0, 1fr))`,
                      }}
                    >
                      {matrix.map((zoneId, i) => {
                        const color =
                          zoneId === null
                            ? '#10241C'
                            : zoneId === 'loft'
                              ? '#34D399'
                              : zoneId === 'corporate'
                                ? '#10B981'
                                : zoneId === 'traffic'
                                  ? '#F59E0B'
                                  : '#065F46'
                        return (
                          <span
                            key={i}
                            className="aspect-square w-full rounded-[1px]"
                            style={{ backgroundColor: color }}
                          />
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* ══════════════ TEMPLATE 3: SIGNAL ORANGE (SWISS POSTER) ══════════════ */}
              {template === 'signal' && (
                <>
                  {/* Swiss Poster Bone Hero Card */}
                  <div className="flex flex-col justify-between bg-[#F4F4F0] p-4 text-[#0A0A0A]">
                    <div className="flex items-center justify-between gap-2 border-b border-black/15 pb-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={avatarSrc}
                          alt={analysis.metadata.owner}
                          onError={() =>
                            setAvatarStep((p) => (p < 2 ? ((p + 1) as 1 | 2) : 2))
                          }
                          className="h-8 w-8 shrink-0 rounded-[2px] border border-black/20 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-mono text-[12px] font-bold text-[#0A0A0A]">
                            {analysis.metadata.fullName}
                          </p>
                          <p className="font-mono text-[10px] text-zinc-600">
                            {analysis.metadata.defaultBranch}
                            {hasStars ? ` · ★ ${formatStarCount(analysis.metadata.stars)}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 bg-[#FF5500] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-white">
                        NO. {analysis.vastu.score}
                      </span>
                    </div>

                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div>
                        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-600">
                          Vastu Index
                        </p>
                        <div className="mt-0.5 flex items-baseline gap-1">
                          <span
                            className="font-display text-6xl font-black leading-none tracking-tight text-[#0A0A0A]"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {analysis.vastu.score}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#FF5500]">
                            /100
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="inline-block whitespace-nowrap border border-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A]">
                          {analysis.vastu.verdict}
                        </span>
                        <p className="mt-1.5 font-mono text-[10px] text-zinc-700 tabular-nums">
                          {analysis.totalFiles.toLocaleString()} files · depth {analysis.vastu.maxDepth}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 2×2 Swiss Zone Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {ZONE_ORDER.map((zoneId) => {
                      const meta = ZONE_META[zoneId]
                      const count = analysis.vastu.zoneCounts[zoneId]
                      const pct = Math.round((count / totalFiles) * 100)
                      const isHot = zoneId === 'traffic'
                      return (
                        <div
                          key={zoneId}
                          style={{
                            backgroundColor: isHot ? '#FF5500' : '#141414',
                            borderColor: isHot
                              ? '#FF5500'
                              : 'rgba(255,255,255,0.16)',
                            color: isHot ? '#0A0A0A' : '#F4F4F0',
                          }}
                          className="border p-3"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="whitespace-nowrap font-mono text-[10px] font-bold uppercase tracking-[0.06em]">
                              {meta.shortLabel}
                            </span>
                            <span
                              className="font-mono text-[10px] font-bold"
                              style={{
                                color: isHot ? '#0A0A0A' : '#FF5500',
                              }}
                            >
                              {pct}%
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-baseline justify-between gap-2">
                            <span
                              className="font-display text-2xl font-extrabold leading-none"
                              style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                              {count.toLocaleString()}
                            </span>
                            <span
                              className="font-mono text-[9px]"
                              style={{
                                color: isHot
                                  ? 'rgba(10,10,10,0.78)'
                                  : '#A1A1AA',
                              }}
                            >
                              {meta.rule}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Left-Accented ARCHITECTURE ROAST */}
                  <div className="border-l-4 border-[#FF5500] bg-[#141414] py-3 pl-3.5 pr-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#FF5500]">
                        ARCHITECTURE ROAST
                      </span>
                      <span className="font-mono text-[9px] text-zinc-400">
                        {analysis.vastu.avgSizeKb.toFixed(1)} KB AVG · {analysis.vastu.bloatedCount} BLOATED
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-4 text-[12.5px] font-medium leading-[1.48] text-[#F4F4F0]">
                      &ldquo;{activeRoast}&rdquo;
                    </p>
                  </div>

                  {/* Signal Orange 28×5 Dot Matrix */}
                  <div className="border border-white/15 bg-[#111111] p-3">
                    <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400">
                      <span>Zone Matrix (28×5)</span>
                      <span className="text-[#FF5500]">
                        {analysis.totalFiles.toLocaleString()} FILES
                      </span>
                    </div>
                    <div
                      className="grid gap-[3px]"
                      style={{
                        gridTemplateColumns: `repeat(${MATRIX_COLS}, minmax(0, 1fr))`,
                      }}
                    >
                      {matrix.map((zoneId, i) => {
                        const color =
                          zoneId === null
                            ? '#222225'
                            : zoneId === 'loft'
                              ? '#F4F4F0'
                              : zoneId === 'corporate'
                                ? '#A1A1AA'
                                : zoneId === 'traffic'
                                  ? '#FF5500'
                                  : '#52525B'
                        return (
                          <span
                            key={i}
                            className="aspect-square w-full rounded-[1px]"
                            style={{ backgroundColor: color }}
                          />
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Branding Footer (Consistent Across All 3 Templates) */}
              <div
                className="flex items-center justify-between border-t pt-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em]"
                style={{
                  borderColor:
                    template === 'emerald'
                      ? 'rgba(16,185,129,0.25)'
                      : 'rgba(255,255,255,0.16)',
                  color:
                    template === 'acid'
                      ? '#D4FF00'
                      : template === 'emerald'
                        ? '#34D399'
                        : '#FF5500',
                }}
              >
                <span className="normal-case">{brandHost}</span>
                <span className="text-zinc-400">CODENAGRI AUDIT</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SpotlightCard>
  )
}
