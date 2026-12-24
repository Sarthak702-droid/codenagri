import NumberFlow from '@number-flow/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  GitBranch,
  Link2,
  Share2,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { ZONE_META, ZONE_ORDER, formatKb, formatStarCount } from '../lib/zones'
import type {
  LockfileEntry,
  RepoMetadata,
  VastuReport,
  VerdictTone,
  ZoneId,
} from '../types/repo'
import { SpotlightCard } from './SpotlightCard'
import { RoastStage } from './RoastStage'

interface VastuScorePanelProps {
  metadata: RepoMetadata
  vastu: VastuReport
  totalFiles: number
  excludedBinaryCount: number
  lockfiles: LockfileEntry[]
  roastOpen: boolean
  onToggleRoast: () => void
  onOpenShareCard: () => void
  onCopyShareLink: () => void
  onInspectFilePath?: (path: string) => void
  onPinRoast?: (text: string) => void
  activeZone: ZoneId | null
  onSelectZone: (zone: ZoneId | null) => void
}

const TONE_STYLES: Record<
  VerdictTone,
  {
    stroke: string
    accentHex: string
    badge: string
    text: string
  }
> = {
  emerald: {
    stroke: '#10B981',
    accentHex: '#10B981',
    badge: 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300',
    text: 'text-emerald-400',
  },
  gold: {
    stroke: '#F59E0B',
    accentHex: '#F59E0B',
    badge: 'bg-amber-500/10 border-amber-500/35 text-amber-300',
    text: 'text-amber-400',
  },
  crimson: {
    stroke: '#EF4444',
    accentHex: '#EF4444',
    badge: 'bg-red-500/10 border-red-500/35 text-red-300',
    text: 'text-red-400',
  },
}

const RING_SIZE = 128
const STROKE_WIDTH = 9
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function VastuScorePanel({
  metadata,
  vastu,
  totalFiles,
  excludedBinaryCount,
  lockfiles,
  roastOpen,
  onToggleRoast,
  onOpenShareCard,
  onCopyShareLink,
  onInspectFilePath,
  onPinRoast,
  activeZone,
  onSelectZone,
}: VastuScorePanelProps) {
  const tone = TONE_STYLES[vastu.verdictTone]
  const clampedScore = Math.max(0, Math.min(100, vastu.score))
  const targetOffset = CIRCUMFERENCE * (1 - clampedScore / 100)
  const totalLockfileBytes = lockfiles.reduce((sum, entry) => sum + entry.sizeBytes, 0)
  const topRoast = vastu.roasts[0] ?? ''
  const extraRoastCount = vastu.roasts.length

  return (
    <SpotlightCard className="rounded-xl p-5 sm:p-6">
      {/* Unified Top Repo Strip (Merged Metadata Bar) */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <a
              href={metadata.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 font-mono text-base font-semibold tracking-tight text-zinc-100 transition hover:text-white sm:text-lg"
            >
              <span>{metadata.fullName}</span>
              <ExternalLink className="h-3.5 w-3.5 text-zinc-500 transition group-hover:text-zinc-200" />
            </a>

            <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-400">
              <GitBranch className="h-3 w-3 text-zinc-500" />
              {metadata.defaultBranch}
            </span>

            {metadata.stars > 0 && (
              <span
                className="inline-flex items-center gap-1 font-mono text-xs text-zinc-300"
                title={`${metadata.stars.toLocaleString()} stars`}
              >
                <Star className="h-3 w-3 text-amber-400" />
                {formatStarCount(metadata.stars)}
              </span>
            )}

            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {totalFiles.toLocaleString()} files · {excludedBinaryCount.toLocaleString()} binaries skipped
            </span>
          </div>

          {metadata.description && (
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
              {metadata.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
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
            onClick={onOpenShareCard}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#D4FF00] px-3.5 py-1.5 text-xs font-bold text-[#080808] transition hover:bg-[#c5ee00]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share Story Card</span>
          </button>
        </div>
      </div>

      {/* Main Score + Ledger + Zone Filter Row */}
      <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-center">
        {/* Ring Gauge + Display Score + Verdict */}
        <div className="flex shrink-0 items-center gap-5">
          <div className="relative h-[128px] w-[128px] shrink-0">
            <svg
              width={RING_SIZE}
              height={RING_SIZE}
              viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
              className="-rotate-90"
              aria-label={`Vastu score ${clampedScore} out of 100`}
            >
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={STROKE_WIDTH}
              />
              <motion.circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={tone.stroke}
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                initial={{ strokeDashoffset: CIRCUMFERENCE }}
                animate={{ strokeDashoffset: targetOffset }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <NumberFlow
                value={clampedScore}
                className={`font-display text-3xl font-extrabold tracking-tight ${tone.text}`}
              />
              <span className="font-mono text-[10px] text-zinc-500">/ 100</span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              Vastu Score
            </p>
            <div
              className={`mt-2 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${tone.badge}`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{vastu.verdict}</span>
            </div>
            <p className="mt-2.5 max-w-[210px] text-xs leading-relaxed text-zinc-400">
              Click any zone below to spotlight it across the map, charts, and file explorer.
            </p>
          </div>
        </div>

        {/* Hairline Stat Ledger + Flat Zone Selector */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* Single Hairline-Divided Horizontal Stat Ledger (Zero Nested Boxes) */}
          <dl className="grid grid-cols-2 border-y border-white/[0.08] sm:grid-cols-5">
            <div className="border-b border-white/[0.08] py-2.5 pr-3 sm:border-b-0 sm:border-r">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Avg Size
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                <NumberFlow
                  value={Number(vastu.avgSizeKb.toFixed(1))}
                  format={{ maximumFractionDigits: vastu.avgSizeKb >= 100 ? 0 : 1 }}
                  suffix=" KB"
                />
              </dd>
            </div>

            <div className="border-b border-l border-white/[0.08] py-2.5 pl-3 pr-3 sm:border-b-0 sm:border-r">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Max Depth
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                <NumberFlow value={vastu.maxDepth} />
                <span className="ml-1 text-[11px] font-normal text-zinc-500">lvl</span>
              </dd>
            </div>

            <div className="border-b border-white/[0.08] py-2.5 pr-3 sm:border-b-0 sm:border-r sm:pl-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Bloated &gt;20K
              </dt>
              <dd
                className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                  vastu.bloatedCount > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                <NumberFlow value={vastu.bloatedCount} />
              </dd>
            </div>

            <div className="border-b border-l border-white/[0.08] py-2.5 pl-3 pr-3 sm:border-b-0 sm:border-r">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                README
              </dt>
              <dd
                className={`mt-1 font-mono text-sm font-semibold ${
                  vastu.hasReadme ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {vastu.hasReadme ? 'Present' : 'Missing'}
              </dd>
            </div>

            <div className="col-span-2 py-2.5 sm:col-span-1 sm:pl-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Lockfiles
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                <NumberFlow value={lockfiles.length} />
                <span className="ml-1.5 text-[11px] font-normal text-zinc-400">
                  ({formatKb(totalLockfileBytes)})
                </span>
              </dd>
            </div>
          </dl>

          {/* Flat High-Contrast 4-Zone Filter Strip */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {ZONE_ORDER.map((zoneId) => {
              const meta = ZONE_META[zoneId]
              const count = vastu.zoneCounts[zoneId]
              const pct = totalFiles > 0 ? Math.round((count / totalFiles) * 100) : 0
              const isActive = activeZone === zoneId
              const isDimmed = activeZone !== null && !isActive

              return (
                <button
                  key={zoneId}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectZone(isActive ? null : zoneId)}
                  className={`flex cursor-pointer flex-col gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'border-white bg-white/[0.08]'
                      : isDimmed
                        ? 'border-white/[0.06] bg-[#0B0B0E] opacity-55 hover:opacity-95'
                        : 'border-white/[0.1] bg-[#0B0B0E] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="truncate text-xs font-medium text-zinc-200">
                        {meta.shortLabel}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                      {isActive ? 'ON' : `${pct}%`}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-between gap-2">
                    <NumberFlow
                      value={count}
                      className="font-mono text-base font-bold tabular-nums text-zinc-100"
                    />
                    <span className="font-mono text-[10px] text-zinc-500">
                      {meta.rule}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Always-Visible #1 Top Roast Callout */}
      {topRoast && (
        <div
          className="mt-5 flex flex-col justify-between gap-3 border-l-2 bg-[#0B0B0E] py-3 pl-4 pr-3 sm:flex-row sm:items-center"
          style={{ borderColor: tone.accentHex }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>Architecture Roast · #1 Verdict</span>
            </div>
            <p className="mt-1 text-sm font-medium leading-relaxed text-zinc-100">
              &ldquo;{topRoast}&rdquo;
            </p>
          </div>

          {extraRoastCount > 1 && (
            <button
              type="button"
              onClick={onToggleRoast}
              aria-expanded={roastOpen}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-md border border-white/[0.14] bg-[#141418] px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-200 transition hover:border-white/30 hover:text-white sm:self-center"
            >
              <span>
                {roastOpen
                  ? 'Hide roasts'
                  : `Show all ${extraRoastCount} roasts`}
              </span>
              <kbd className="hidden rounded border border-white/10 bg-black/40 px-1 py-0.5 text-[10px] text-zinc-400 sm:inline">
                R
              </kbd>
              {roastOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              )}
            </button>
          )}
        </div>
      )}

      {/* Deductions Row */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3.5">
        <span className="mr-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Deductions:
        </span>
        {vastu.penalties.length > 0 ? (
          vastu.penalties.map((penalty) => (
            <span
              key={`${penalty.label}-${penalty.delta}`}
              title={penalty.detail}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-500/25 bg-red-500/10 px-2 py-0.5 text-[11px] text-red-200"
            >
              <span className="font-medium">{penalty.label}</span>
              <span className="font-mono font-semibold text-red-400">
                {penalty.delta}
              </span>
            </span>
          ))
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Zero Vastu deductions</span>
          </span>
        )}
      </div>

      {/* Expandable Full Interactive Roast Stage */}
      <AnimatePresence initial={false}>
        {roastOpen ? (
          <motion.div
            key="roast-panel"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <RoastStage
              items={vastu.roastItems}
              targetLabel={metadata.fullName}
              ownerLogin={metadata.owner}
              avatarDataUrl={metadata.ownerAvatarDataUrl}
              avatarUrl={metadata.ownerAvatarUrl}
              verdictTone={vastu.verdictTone}
              score={vastu.score}
              onInspectFilePath={onInspectFilePath}
              onPinRoast={onPinRoast}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </SpotlightCard>
  )
}
