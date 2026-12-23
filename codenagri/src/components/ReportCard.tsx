import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { toast } from 'sonner'
import { AlertCircle, Check, Download, Link2, Loader2 } from 'lucide-react'
import { ZONE_META, ZONE_ORDER, formatStarCount } from '../lib/zones'
import { buildInitialsSvgDataUrl, resolveBestAvatarSrc } from '../lib/avatar'
import { celebrateCardExport } from '../lib/celebrate'
import type { RepoAnalysis, VerdictTone } from '../types/repo'
import { SpotlightCard } from './SpotlightCard'

interface ReportCardProps {
  analysis: RepoAnalysis
  featuredRoast?: string | null
  onCopyShareLink: () => void
}

type ExportStatus = 'idle' | 'exporting' | 'downloaded' | 'error'
type CardTheme = 'obsidian' | 'paper' | 'mono'

const CURRENT_YEAR = new Date().getFullYear()

const THEME_META: ReadonlyArray<{ id: CardTheme; label: string }> = [
  { id: 'obsidian', label: 'Obsidian' },
  { id: 'paper', label: 'Paper' },
  { id: 'mono', label: 'Mono' },
]

const TONE_COLOR: Record<VerdictTone, { dark: string; light: string }> = {
  emerald: { dark: '#10B981', light: '#059669' },
  gold: { dark: '#F59E0B', light: '#B45309' },
  crimson: { dark: '#EF4444', light: '#B91C1C' },
}

const THEME_TOKENS: Record<
  CardTheme,
  {
    bg: string
    border: string
    rule: string
    ink: string
    muted: string
    subtle: string
    barBg: string
    noteBg: string
    markBg: string
    markBorder: string
    isLight: boolean
  }
> = {
  obsidian: {
    bg: '#0C0C0E',
    border: 'rgba(255,255,255,0.12)',
    rule: 'rgba(255,255,255,0.09)',
    ink: '#FAFAFA',
    muted: '#A1A1AA',
    subtle: '#71717A',
    barBg: 'rgba(255,255,255,0.06)',
    noteBg: 'rgba(255,255,255,0.025)',
    markBg: '#141418',
    markBorder: 'rgba(255,255,255,0.14)',
    isLight: false,
  },
  paper: {
    bg: '#FAF9F6',
    border: '#D6D3CD',
    rule: '#E4E2DC',
    ink: '#111110',
    muted: '#52524E',
    subtle: '#787771',
    barBg: '#EAE8E3',
    noteBg: '#F2F1EC',
    markBg: '#141414',
    markBorder: '#141414',
    isLight: true,
  },
  mono: {
    bg: '#09090B',
    border: 'rgba(255,255,255,0.18)',
    rule: 'rgba(255,255,255,0.11)',
    ink: '#FAFAFA',
    muted: '#A1A1AA',
    subtle: '#63636B',
    barBg: 'rgba(255,255,255,0.08)',
    noteBg: 'transparent',
    markBg: '#09090B',
    markBorder: 'rgba(255,255,255,0.22)',
    isLight: false,
  },
}

export function ReportCard({
  analysis,
  featuredRoast = null,
  onCopyShareLink,
}: ReportCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const resetTimerRef = useRef<number | null>(null)
  const [status, setStatus] = useState<ExportStatus>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [theme, setTheme] = useState<CardTheme>('obsidian')
  const [avatarStep, setAvatarStep] = useState<0 | 1 | 2>(0)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const t = THEME_TOKENS[theme]
  const accent =
    theme === 'mono'
      ? '#FAFAFA'
      : t.isLight
        ? TONE_COLOR[analysis.vastu.verdictTone].light
        : TONE_COLOR[analysis.vastu.verdictTone].dark
  const totalFiles = Math.max(1, analysis.totalFiles)
  const topRoast =
    featuredRoast ||
    analysis.vastu.roastItems?.[0]?.lines.brutal ||
    analysis.vastu.roasts[0] ||
    'Balanced plots, calm corridors, and minimal traffic at peak hours.'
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

  const handleDownload = async () => {
    if (!cardRef.current || status === 'exporting') return
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }

    setStatus('exporting')
    setErrorMsg(null)

    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: t.bg,
        cacheBust: true,
      })

      const filename = `${analysis.metadata.owner}-${analysis.metadata.repo}-${theme}-codenagri.png`
      const link = document.createElement('a')
      link.download = filename
      link.href = dataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setStatus('downloaded')
      celebrateCardExport()
      toast.success(`Saved ${filename}`)
      resetTimerRef.current = window.setTimeout(() => setStatus('idle'), 2400)
    } catch {
      setStatus('error')
      setErrorMsg('Could not generate the PNG card in this browser. Please try again.')
      toast.error('Failed to export PNG report card')
    }
  }

  return (
    <SpotlightCard className="rounded-xl p-5 sm:p-6">
      {/* Clean Flat Toolbar */}
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-100 sm:text-base">
            Report Card
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Flat architectural print snapshot · exports at 2× PNG with owner avatar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Theme Picker */}
          <div
            role="group"
            aria-label="Card theme"
            className="inline-flex items-center rounded-md border border-white/[0.1] bg-[#09090B] p-0.5"
          >
            {THEME_META.map((item) => {
              const active = theme === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={`cursor-pointer rounded-[4px] px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-white/[0.12] text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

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
            disabled={status === 'exporting'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              status === 'downloaded'
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'bg-[#FAFAFA] text-[#09090B] hover:bg-zinc-200'
            }`}
          >
            {status === 'exporting' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Exporting…</span>
              </>
            ) : status === 'downloaded' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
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

      {/* Exportable Surface — zero radial glows, zero box soup, pure Swiss grid */}
      <div className="overflow-x-auto py-1">
        <div
          ref={cardRef}
          className="mx-auto w-full min-w-[320px] max-w-[780px] overflow-hidden rounded-lg border p-6 sm:p-8"
          style={{
            backgroundColor: t.bg,
            borderColor: t.border,
            color: t.ink,
            fontFamily:
              theme === 'mono'
                ? '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
                : 'Inter, ui-sans-serif, system-ui, sans-serif',
          }}
        >
          {/* Masthead */}
          <div
            className="flex items-center justify-between gap-4 border-b pb-4"
            style={{ borderColor: t.rule }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="grid h-5 w-5 grid-cols-2 grid-rows-2 gap-[2px] rounded-[3px] border p-[2px]"
                style={{ backgroundColor: t.markBg, borderColor: t.markBorder }}
              >
                <span className="rounded-[0.5px]" style={{ backgroundColor: '#10B981' }} />
                <span className="rounded-[0.5px]" style={{ backgroundColor: '#F59E0B' }} />
                <span className="rounded-[0.5px]" style={{ backgroundColor: '#52525B' }} />
                <span className="rounded-[0.5px]" style={{ backgroundColor: '#EF4444' }} />
              </div>
              <span
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: t.ink }}
              >
                CodeNagri
              </span>
              <span
                className="font-mono text-[10px] uppercase tracking-[0.12em]"
                style={{ color: t.subtle }}
              >
                / Repo Audit
              </span>
            </div>

            <div
              className="flex items-center gap-3 font-mono text-[10.5px]"
              style={{ color: t.muted }}
            >
              <span>{analysis.metadata.defaultBranch}</span>
              <span style={{ color: t.subtle }}>·</span>
              <span>{formatStarCount(analysis.metadata.stars)} stars</span>
            </div>
          </div>

          {/* Hero Split: Owner Avatar + Title vs. Editorial Score Numeral */}
          <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="flex min-w-0 items-center gap-4">
              <img
                src={avatarSrc}
                alt={`${analysis.metadata.owner} avatar`}
                onError={() => setAvatarStep((prev) => (prev < 2 ? ((prev + 1) as 1 | 2) : 2))}
                className="h-12 w-12 shrink-0 rounded-md border object-cover"
                style={{ borderColor: t.rule }}
              />
              <div className="min-w-0">
                <p
                  className="truncate font-mono text-lg tracking-tight sm:text-2xl"
                  style={{ color: t.muted, letterSpacing: '-0.025em' }}
                >
                  {analysis.metadata.owner}/
                  <span style={{ color: t.ink, fontWeight: 600 }}>
                    {analysis.metadata.repo}
                  </span>
                </p>
                <p
                  className="mt-1 truncate text-xs"
                  style={{ color: t.subtle }}
                >
                  {analysis.metadata.description ||
                    `${analysis.totalFiles.toLocaleString()} source files surveyed across ${analysis.vastu.maxDepth} directory levels`}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 text-xs font-medium">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                  <span style={{ color: accent }}>{analysis.vastu.verdict}</span>
                </div>
              </div>
            </div>

            <div className="shrink-0 sm:text-right">
              <p
                className="font-mono text-[10px] uppercase tracking-[0.14em]"
                style={{ color: t.subtle }}
              >
                Vastu Score
              </p>
              <div className="mt-0.5 flex items-baseline gap-1 sm:justify-end">
                <span
                  className="font-mono text-5xl font-semibold leading-none sm:text-6xl"
                  style={{
                    color: accent,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {analysis.vastu.score}
                </span>
                <span
                  className="font-mono text-sm"
                  style={{ color: t.subtle }}
                >
                  /100
                </span>
              </div>
              <div
                className="mt-2 h-[2px] w-full overflow-hidden sm:ml-auto sm:w-28"
                style={{ backgroundColor: t.barBg }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(2, Math.min(100, analysis.vastu.score))}%`,
                    backgroundColor: accent,
                  }}
                />
              </div>
            </div>
          </div>

          {/* True Proportional Zone Distribution Bar */}
          <div className="mt-7">
            <div
              className="flex h-2 w-full gap-[2px] overflow-hidden"
              style={{ backgroundColor: t.barBg }}
            >
              {ZONE_ORDER.map((zoneId) => {
                const count = analysis.vastu.zoneCounts[zoneId]
                if (count === 0) return null
                const pct = (count / totalFiles) * 100
                const meta = ZONE_META[zoneId]
                return (
                  <div
                    key={zoneId}
                    style={{
                      width: `${pct}%`,
                      backgroundColor:
                        theme === 'mono'
                          ? zoneId === 'loft'
                            ? '#FAFAFA'
                            : zoneId === 'corporate'
                              ? '#A1A1AA'
                              : zoneId === 'traffic'
                                ? '#52525B'
                                : '#27272A'
                          : meta.color,
                    }}
                  />
                )
              })}
            </div>
          </div>

          {/* Hairline-Divided 4-Column Zone Index (Zero Nested Boxes) */}
          <div
            className="mt-3 grid grid-cols-2 border-y sm:grid-cols-4"
            style={{ borderColor: t.rule }}
          >
            {ZONE_ORDER.map((zoneId, idx) => {
              const meta = ZONE_META[zoneId]
              const count = analysis.vastu.zoneCounts[zoneId]
              const pct = Math.round((count / totalFiles) * 100)
              const swatch =
                theme === 'mono'
                  ? zoneId === 'loft'
                    ? '#FAFAFA'
                    : zoneId === 'corporate'
                      ? '#A1A1AA'
                      : zoneId === 'traffic'
                        ? '#52525B'
                        : '#27272A'
                  : meta.color

              return (
                <div
                  key={zoneId}
                  className="py-4"
                  style={{
                    paddingLeft: idx > 0 ? 16 : 0,
                    paddingRight: 12,
                    borderLeft: idx > 0 ? `1px solid ${t.rule}` : undefined,
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-[1px]"
                      style={{ backgroundColor: swatch }}
                    />
                    <span
                      className="truncate font-mono text-[10px] uppercase tracking-[0.06em]"
                      style={{ color: t.subtle }}
                    >
                      {meta.shortLabel}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span
                      className="font-mono text-2xl font-semibold leading-none"
                      style={{ color: t.ink, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {count.toLocaleString()}
                    </span>
                    <span
                      className="font-mono text-[10px]"
                      style={{ color: t.subtle }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <p
                    className="mt-1 font-mono text-[10px]"
                    style={{ color: t.subtle }}
                  >
                    {meta.rule}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Understated Editorial Audit Note (Left Rule, No Box Soup) */}
          <div
            className="mt-5 border-l-2 py-1 pl-4"
            style={{ borderColor: accent, backgroundColor: t.noteBg }}
          >
            <p className="text-xs leading-relaxed sm:text-[13px]" style={{ color: t.muted }}>
              {topRoast}
            </p>
          </div>

          {/* Colophon Footer */}
          <div
            className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 font-mono text-[10px] uppercase tracking-[0.08em]"
            style={{ borderColor: t.rule, color: t.subtle }}
          >
            <span>
              {analysis.totalFiles.toLocaleString()} files · depth {analysis.vastu.maxDepth} · {analysis.vastu.bloatedCount} bloated · avg {analysis.vastu.avgSizeKb.toFixed(1)} kb
            </span>
            <span style={{ color: t.muted }}>codenagri / {CURRENT_YEAR}</span>
          </div>
        </div>
      </div>
    </SpotlightCard>
  )
}
