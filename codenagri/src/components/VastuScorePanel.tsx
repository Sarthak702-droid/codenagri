import NumberFlow from '@number-flow/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  FileWarning,
  Flame,
  FolderTree,
  HardDrive,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { ZONE_META, ZONE_ORDER, formatKb } from '../lib/zones'
import type { LockfileEntry, VastuReport, VerdictTone, ZoneId } from '../types/repo'
import { SpotlightCard } from './SpotlightCard'

interface VastuScorePanelProps {
  vastu: VastuReport
  totalFiles: number
  lockfiles: LockfileEntry[]
  roastOpen: boolean
  onToggleRoast: () => void
  activeZone: ZoneId | null
  onSelectZone: (zone: ZoneId | null) => void
}

const TONE_STYLES: Record<
  VerdictTone,
  {
    stroke: string
    glow: string
    badge: string
    text: string
  }
> = {
  emerald: {
    stroke: '#10B981',
    glow: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.45))',
    badge: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    text: 'text-emerald-400',
  },
  gold: {
    stroke: '#F59E0B',
    glow: 'drop-shadow(0 0 12px rgba(245, 158, 11, 0.45))',
    badge: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
    text: 'text-amber-400',
  },
  crimson: {
    stroke: '#EF4444',
    glow: 'drop-shadow(0 0 12px rgba(239, 68, 68, 0.45))',
    badge: 'bg-red-500/15 border-red-500/35 text-red-300',
    text: 'text-red-400',
  },
}

const RING_SIZE = 132
const STROKE_WIDTH = 10
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function VastuScorePanel({
  vastu,
  totalFiles,
  lockfiles,
  roastOpen,
  onToggleRoast,
  activeZone,
  onSelectZone,
}: VastuScorePanelProps) {
  const tone = TONE_STYLES[vastu.verdictTone]
  const clampedScore = Math.max(0, Math.min(100, vastu.score))
  const targetOffset = CIRCUMFERENCE * (1 - clampedScore / 100)
  const totalLockfileBytes = lockfiles.reduce((sum, entry) => sum + entry.sizeBytes, 0)

  return (
    <SpotlightCard className="rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        {/* Animated SVG Circular Ring Gauge + Rolling Score */}
        <div className="flex shrink-0 items-center gap-5">
          <div className="relative h-[132px] w-[132px] shrink-0">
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
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                style={{ filter: tone.glow }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <NumberFlow
                value={clampedScore}
                className={`font-mono text-3xl font-bold tracking-tight ${tone.text}`}
              />
              <span className="font-mono text-[11px] text-zinc-400">/ 100</span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              Architecture Vastu Score
            </p>
            <div
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tone.badge}`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{vastu.verdict}</span>
            </div>
            <p className="mt-2.5 max-w-[210px] text-xs leading-relaxed text-zinc-400">
              Audited across{' '}
              <span className="font-mono text-zinc-200">
                {totalFiles.toLocaleString()}
              </span>{' '}
              source files. Click any zone card below to spotlight it.
            </p>
          </div>
        </div>

        {/* Metrics + Interactive Zone Breakdown */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* Compact Animated Metric Row */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <HardDrive className="h-3.5 w-3.5 text-zinc-400" />
                <span>Avg Size</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-100">
                <NumberFlow
                  value={Number(vastu.avgSizeKb.toFixed(1))}
                  format={{ maximumFractionDigits: vastu.avgSizeKb >= 100 ? 0 : 1 }}
                  suffix=" KB"
                />
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <FolderTree className="h-3.5 w-3.5 text-zinc-400" />
                <span>Max Depth</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-100">
                <NumberFlow value={vastu.maxDepth} />
                <span className="ml-1 text-[11px] font-normal text-zinc-500">levels</span>
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <FileWarning className="h-3.5 w-3.5 text-red-400/90" />
                <span>Bloated &gt;20K</span>
              </div>
              <p
                className={`mt-1 font-mono text-sm font-semibold ${
                  vastu.bloatedCount > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                <NumberFlow value={vastu.bloatedCount} />
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                {vastu.hasReadme ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 text-red-400" />
                )}
                <span>README</span>
              </div>
              <p
                className={`mt-1 text-sm font-semibold ${
                  vastu.hasReadme ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {vastu.hasReadme ? 'Present' : 'Missing'}
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Lock className="h-3.5 w-3.5 text-amber-400/90" />
                <span>Lockfiles</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-100">
                <NumberFlow value={lockfiles.length} />
                <span className="ml-1.5 text-[11px] font-normal text-zinc-400">
                  ({formatKb(totalLockfileBytes)})
                </span>
              </p>
            </div>
          </div>

          {/* Interactive 4-Card Zone Breakdown Grid (Click to Spotlight) */}
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {ZONE_ORDER.map((zoneId) => {
              const meta = ZONE_META[zoneId]
              const count = vastu.zoneCounts[zoneId]
              const pct = totalFiles > 0 ? Math.round((count / totalFiles) * 100) : 0
              const isActive = activeZone === zoneId
              const isDimmed = activeZone !== null && !isActive

              return (
                <motion.button
                  key={zoneId}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  aria-pressed={isActive}
                  onClick={() => onSelectZone(isActive ? null : zoneId)}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-3.5 py-3 text-left transition ${
                    isActive
                      ? 'border-white/40 bg-white/[0.1] shadow-lg'
                      : isDimmed
                        ? 'border-white/[0.05] bg-white/[0.015] opacity-55 hover:opacity-95'
                        : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                  }`}
                  style={
                    isActive
                      ? { boxShadow: `0 0 20px ${meta.color}28` }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: meta.color,
                          boxShadow: `0 0 8px ${meta.color}66`,
                        }}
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
                      className="font-mono text-lg font-bold text-zinc-100"
                    />
                    <span className="font-mono text-[10px] text-zinc-400">
                      {meta.rule}
                    </span>
                  </div>
                </motion.button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Penalties & Roast Switch Footer */}
      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-white/[0.08] pt-4 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="mr-0.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Deductions:
          </span>
          {vastu.penalties.length > 0 ? (
            vastu.penalties.map((penalty) => (
              <span
                key={`${penalty.label}-${penalty.delta}`}
                title={penalty.detail}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] text-red-200"
              >
                <span className="font-medium">{penalty.label}</span>
                <span className="font-mono font-semibold text-red-400">
                  {penalty.delta}
                </span>
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Zero Vastu deductions</span>
            </span>
          )}
        </div>

        {/* Accessible Roast Switch */}
        <div className="flex shrink-0 items-center gap-3">
          <span className="inline-flex select-none items-center gap-1.5 text-xs font-medium text-zinc-200">
            <Flame
              className={`h-4 w-4 transition-colors ${
                roastOpen ? 'text-amber-400' : 'text-zinc-500'
              }`}
            />
            <span>Roast My Architecture</span>
            <kbd className="hidden rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline">
              R
            </kbd>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={roastOpen}
            aria-label="Roast My Architecture"
            onClick={onToggleRoast}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 ${
              roastOpen
                ? 'border-amber-400/60 bg-amber-500/25'
                : 'border-white/15 bg-white/[0.08]'
            }`}
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 32 }}
              className={`inline-block h-4 w-4 rounded-full shadow-sm ${
                roastOpen
                  ? 'translate-x-[22px] bg-amber-400'
                  : 'translate-x-[3px] bg-zinc-300'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Smoothly Revealed Roast Drawer */}
      <AnimatePresence initial={false}>
        {roastOpen ? (
          <motion.div
            key="roast-panel"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
              <div className="mb-3 flex items-center gap-2">
                <Flame className="h-4 w-4 shrink-0 text-amber-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Architectural Vastu Roast
                </h3>
              </div>
              <ul className="space-y-2.5">
                {vastu.roasts.map((line, index) => (
                  <motion.li
                    key={`${index}-${line.slice(0, 24)}`}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.06, duration: 0.2 }}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-200"
                  >
                    <span className="mt-0.5 shrink-0 font-mono text-[11px] text-amber-400/90">
                      0{index + 1}
                    </span>
                    <span>{line}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </SpotlightCard>
  )
}
