import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { toast } from 'sonner'
import {
  AlertCircle,
  Check,
  Download,
  Link2,
  Loader2,
  Map,
  Quote,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { ZONE_META, ZONE_ORDER, formatStarCount } from '../lib/zones'
import { celebrateCardExport } from '../lib/celebrate'
import type { RepoAnalysis, VerdictTone } from '../types/repo'
import { SpotlightCard } from './SpotlightCard'

interface ReportCardProps {
  analysis: RepoAnalysis
  onCopyShareLink: () => void
}

type ExportStatus = 'idle' | 'exporting' | 'downloaded' | 'error'

const TONE_PALETTE: Record<
  VerdictTone,
  {
    accent: string
    glow: string
    badgeBg: string
    badgeBorder: string
    badgeText: string
  }
> = {
  emerald: {
    accent: '#10B981',
    glow: 'rgba(16, 185, 129, 0.22)',
    badgeBg: 'rgba(16, 185, 129, 0.14)',
    badgeBorder: 'rgba(16, 185, 129, 0.42)',
    badgeText: '#6EE7B7',
  },
  gold: {
    accent: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.22)',
    badgeBg: 'rgba(245, 158, 11, 0.14)',
    badgeBorder: 'rgba(245, 158, 11, 0.42)',
    badgeText: '#FCD34D',
  },
  crimson: {
    accent: '#EF4444',
    glow: 'rgba(239, 68, 68, 0.22)',
    badgeBg: 'rgba(239, 68, 68, 0.14)',
    badgeBorder: 'rgba(239, 68, 68, 0.42)',
    badgeText: '#FCA5A5',
  },
}

export function ReportCard({ analysis, onCopyShareLink }: ReportCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const resetTimerRef = useRef<number | null>(null)
  const [status, setStatus] = useState<ExportStatus>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const palette = TONE_PALETTE[analysis.vastu.verdictTone]
  const topRoast =
    analysis.vastu.roasts[0] ??
    'Balanced plots, calm corridors, and minimal traffic at peak hours.'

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
        backgroundColor: '#09090B',
        cacheBust: true,
      })

      const filename = `${analysis.metadata.owner}-${analysis.metadata.repo}-codenagri.png`
      const link = document.createElement('a')
      link.download = filename
      link.href = dataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setStatus('downloaded')
      celebrateCardExport()
      toast.success(`Saved ${filename}`)
      resetTimerRef.current = window.setTimeout(() => {
        setStatus('idle')
      }, 2500)
    } catch {
      setStatus('error')
      setErrorMsg('Could not generate the PNG card in this browser. Please try again.')
      toast.error('Failed to export PNG report card')
    }
  }

  return (
    <SpotlightCard className="rounded-2xl p-5 sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Shareable Vastu Report Card
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Export a crisp 2× PNG snapshot or share a direct deep link to this audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopyShareLink}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white"
          >
            <Link2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Copy Link</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={status === 'exporting'}
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-65 ${
              status === 'downloaded'
                ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border border-white/20 bg-zinc-100 text-zinc-950 shadow-[0_6px_24px_rgba(255,255,255,0.12)] hover:bg-white'
            }`}
          >
            {status === 'exporting' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Exporting PNG...</span>
              </>
            ) : status === 'downloaded' ? (
              <>
                <Check className="h-4 w-4" />
                <span>Downloaded!</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Download Vastu Card</span>
              </>
            )}
          </button>
        </div>
      </div>

      {status === 'error' && errorMsg ? (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Exportable Card Surface: flat, studio-printed, NO backdrop-filter or cross-origin images */}
      <div className="overflow-x-auto py-1">
        <div
          ref={cardRef}
          className="relative mx-auto w-full min-w-[320px] max-w-[760px] overflow-hidden rounded-2xl border p-6 sm:p-8"
          style={{
            backgroundColor: '#09090B',
            borderColor: 'rgba(255, 255, 255, 0.14)',
            backgroundImage: `radial-gradient(circle at 88% 14%, ${palette.glow}, transparent 42%), radial-gradient(circle at 12% 90%, rgba(16, 185, 129, 0.1), transparent 44%), linear-gradient(155deg, rgba(24, 24, 27, 0.96) 0%, rgba(9, 9, 11, 1) 100%)`,
          }}
        >
          {/* Top Brand Strip */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg border"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                }}
              >
                <Map className="h-4 w-4" style={{ color: '#34D399' }} />
              </div>
              <div>
                <p className="text-sm font-bold leading-none tracking-tight text-zinc-100">
                  Code<span style={{ color: '#10B981' }}>Nagri</span>
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                  Vastu &amp; Tech-Park Audit
                </p>
              </div>
            </div>

            <div
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderColor: 'rgba(255, 255, 255, 0.12)',
                color: '#E4E4E7',
              }}
            >
              <Star className="h-3.5 w-3.5" style={{ color: '#F59E0B' }} />
              <span>{formatStarCount(analysis.metadata.stars)}</span>
            </div>
          </div>

          {/* Repo Header + Score */}
          <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-xl font-bold text-white sm:text-2xl">
                {analysis.metadata.fullName}
              </p>
              {analysis.metadata.description ? (
                <p className="mt-1.5 truncate text-sm text-zinc-400">
                  {analysis.metadata.description}
                </p>
              ) : (
                <p className="mt-1.5 text-sm italic text-zinc-500">
                  {analysis.totalFiles.toLocaleString()} source files surveyed
                </p>
              )}
              <div
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: palette.badgeBg,
                  borderColor: palette.badgeBorder,
                  color: palette.badgeText,
                }}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>{analysis.vastu.verdict}</span>
              </div>
            </div>

            <div
              className="min-w-[138px] shrink-0 rounded-2xl border px-5 py-4 text-center"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                borderColor: palette.badgeBorder,
              }}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                Vastu Score
              </p>
              <p
                className="mt-1 font-mono text-4xl font-bold leading-none tracking-tight"
                style={{ color: palette.accent }}
              >
                {analysis.vastu.score}
              </p>
              <p className="mt-1 font-mono text-xs text-zinc-400">/ 100</p>
            </div>
          </div>

          {/* 4-Column Zone Breakdown */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ZONE_ORDER.map((zoneId) => {
              const meta = ZONE_META[zoneId]
              const count = analysis.vastu.zoneCounts[zoneId]
              return (
                <div
                  key={zoneId}
                  className="rounded-xl border px-3.5 py-3"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    borderColor: 'rgba(255, 255, 255, 0.09)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate text-[11px] font-medium text-zinc-300">
                      {meta.shortLabel}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xl font-bold leading-none text-white">
                    {count.toLocaleString()}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-zinc-500">
                    {meta.rule}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Top Roast Line */}
          <div
            className="mt-6 flex items-start gap-3 rounded-xl border px-4 py-3.5"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.025)',
              borderColor: 'rgba(255, 255, 255, 0.08)',
            }}
          >
            <Quote
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: palette.accent }}
            />
            <p className="text-sm leading-relaxed text-zinc-200">
              &ldquo;{topRoast}&rdquo;
            </p>
          </div>

          {/* Watermark Footer */}
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[11px] text-zinc-500">
            <span>
              {analysis.totalFiles.toLocaleString()} files &bull; Max depth{' '}
              {analysis.vastu.maxDepth} &bull; {analysis.vastu.bloatedCount} bloated
            </span>
            <span className="text-zinc-400">Built with CodeNagri</span>
          </div>
        </div>
      </div>
    </SpotlightCard>
  )
}
