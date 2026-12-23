import { motion } from 'framer-motion'
import { ArrowUpRight, Command } from 'lucide-react'
import { ZONE_META, ZONE_ORDER } from '../lib/zones'
import type { WorkspaceTab, ZoneId } from '../types/repo'

interface LandingShowcaseProps {
  onLaunchDemo: (repo: string, tab: WorkspaceTab) => void
  onOpenPalette: () => void
}

const ZONE_INDEX: Record<
  ZoneId,
  { num: string; summary: string; example: string }
> = {
  loft: {
    num: '01',
    summary: 'Small, focused modules that stay effortless to read and review.',
    example: 'packages/react/index.js',
  },
  corporate: {
    num: '02',
    summary: 'Mid-sized blocks carrying real domain logic before bloat sets in.',
    example: 'packages/react/src/ReactHooks.js',
  },
  traffic: {
    num: '03',
    summary: 'Files past 20 KB that slow code review and invite merge conflicts.',
    example: 'dist/lodash.js · 533 KB',
  },
  bunker: {
    num: '04',
    summary: 'Buried five or more directories deep inside nested utility trees.',
    example: 'a/b/c/d/e/helper.ts · d6',
  },
}

const DEPTH_BARS = [
  { label: 'd0', pct: 8, color: '#10B981' },
  { label: 'd1', pct: 12, color: '#10B981' },
  { label: 'd2', pct: 38, color: '#10B981' },
  { label: 'd3', pct: 52, color: '#F59E0B' },
  { label: 'd4', pct: 64, color: '#F59E0B' },
  { label: 'd5', pct: 28, color: '#52525B' },
  { label: 'd6', pct: 19, color: '#52525B' },
  { label: 'd7', pct: 92, color: '#52525B' },
  { label: 'd8', pct: 46, color: '#52525B' },
]

export function LandingShowcase({
  onLaunchDemo,
  onOpenPalette,
}: LandingShowcaseProps) {
  return (
    <div className="space-y-24 py-20 sm:py-24">
      {/* Hairline-Divided 4-Column Zoning Index (Zero Box Soup) */}
      <motion.section
        aria-label="Zoning Classification"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-10 max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500">
            Zoning Index
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-zinc-50 sm:text-3xl">
            Every source file is classified by size and folder depth.
          </h2>
        </div>

        <div className="grid grid-cols-1 border-t border-white/[0.08] sm:grid-cols-2 lg:grid-cols-4">
          {ZONE_ORDER.map((zoneId, idx) => {
            const meta = ZONE_META[zoneId]
            const extra = ZONE_INDEX[zoneId]
            return (
              <div
                key={zoneId}
                className={`flex flex-col justify-between border-b border-white/[0.08] py-7 sm:px-6 ${
                  idx === 0 ? 'lg:pl-0' : ''
                } ${idx === 3 ? 'lg:pr-0' : ''} ${
                  idx % 2 === 1 ? 'sm:border-l' : ''
                } ${idx > 0 ? 'lg:border-l' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-zinc-600">
                      {extra.num}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {meta.rule}
                    </span>
                  </div>

                  <div className="mt-6 flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: meta.color }}
                    />
                    <h3 className="text-sm font-medium text-zinc-100">
                      {meta.label}
                    </h3>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {extra.summary}
                  </p>
                </div>

                <p className="mt-6 truncate font-mono text-[11px] text-zinc-500">
                  {extra.example}
                </p>
              </div>
            )
          })}
        </div>
      </motion.section>

      {/* Asymmetric 2-Row Feature Ledger */}
      <section className="space-y-20 border-t border-white/[0.08] pt-20">
        {/* Row 1 — Multi-View Map & Drill-Down */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500">
              Spatial Navigation
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-zinc-50">
              Treemap, Sunburst, and live folder drill-down.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Click any directory to zoom inside its subtree with full
              breadcrumbs. Switch between Grouped, Flat Plots, and radial
              Sunburst views, or spotlight a single zone across the whole app.
            </p>
            <button
              type="button"
              onClick={() => onLaunchDemo('facebook/react', 'map')}
              className="mt-6 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-zinc-200 transition hover:text-white"
            >
              <span>Explore facebook/react map</span>
              <ArrowUpRight className="h-4 w-4 text-zinc-500" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0E0E11] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4 font-mono text-[11px]">
                <div className="flex items-center gap-1.5 text-zinc-500">
                  <span>react</span>
                  <span>/</span>
                  <span>packages</span>
                  <span>/</span>
                  <span className="text-zinc-200">react-dom</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="rounded bg-white/[0.07] px-2 py-0.5 text-zinc-200">
                    Treemap
                  </span>
                  <span>Sunburst</span>
                  <span>Flat</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-6 gap-1.5">
                <div className="col-span-3 h-20 rounded-[6px] bg-[#EF4444]/85 p-2.5">
                  <span className="font-mono text-[10px] font-medium text-zinc-950">
                    src/__tests__/ReactDOMFloat.js
                  </span>
                </div>
                <div className="col-span-2 h-20 rounded-[6px] bg-[#52525B] p-2.5">
                  <span className="font-mono text-[10px] font-medium text-zinc-100">
                    client/hydration/
                  </span>
                </div>
                <div className="col-span-1 h-20 rounded-[6px] bg-[#F59E0B]/85 p-2.5">
                  <span className="font-mono text-[10px] font-medium text-zinc-950">
                    events
                  </span>
                </div>
                <div className="col-span-2 h-14 rounded-[6px] bg-[#F59E0B]/80 p-2">
                  <span className="font-mono text-[10px] font-medium text-zinc-950">
                    ReactDOMRoot.js
                  </span>
                </div>
                <div className="col-span-1 h-14 rounded-[6px] bg-[#10B981]/85 p-2">
                  <span className="font-mono text-[10px] font-medium text-zinc-950">
                    index
                  </span>
                </div>
                <div className="col-span-3 h-14 rounded-[6px] bg-[#52525B]/80 p-2">
                  <span className="font-mono text-[10px] font-medium text-zinc-200">
                    src/server/fizz/instructions/
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Row 2 — Analytics, Virtualized Explorer & ⌘K */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12"
        >
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0E0E11] p-6">
              <div className="mb-4 flex items-center justify-between text-[11px] text-zinc-500">
                <span className="font-mono">Depth distribution (d0 → d8)</span>
                <span className="font-mono text-zinc-400">7,173 files</span>
              </div>
              <div className="flex h-36 items-end gap-2">
                {DEPTH_BARS.map((bar) => (
                  <div
                    key={bar.label}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div
                      className="w-full rounded-t-[4px] transition-opacity hover:opacity-100"
                      style={{
                        height: `${bar.pct}%`,
                        backgroundColor: bar.color,
                        opacity: 0.85,
                      }}
                    />
                    <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500">
              Audit &amp; Discovery
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-zinc-50">
              Built for massive monorepos.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Inspect folder depth histograms, Top 10 bloated offenders, and a
              virtualized table scrolling thousands of files at 60 fps. Jump
              anywhere instantly with the command palette.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onLaunchDemo('facebook/react', 'analytics')}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-zinc-200 transition hover:text-white"
              >
                <span>Open analytics</span>
                <ArrowUpRight className="h-4 w-4 text-zinc-500" />
              </button>
              <button
                type="button"
                onClick={onOpenPalette}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-zinc-400 transition hover:text-zinc-100"
              >
                <Command className="h-3.5 w-3.5" />
                <span>Command palette</span>
              </button>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  )
}
