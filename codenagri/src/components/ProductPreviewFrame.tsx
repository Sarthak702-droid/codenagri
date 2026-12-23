import { useRef, useState } from 'react'
import NumberFlow from '@number-flow/react'
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import type { ZoneId } from '../types/repo'
import { ZONE_META, ZONE_ORDER } from '../lib/zones'

interface ProductPreviewFrameProps {
  onLaunchRepo: (repo: string) => void
}

interface PreviewTile {
  path: string
  label: string
  size: string
  depth: number
  zone: ZoneId
  area: string
}

interface PreviewDataset {
  id: string
  fullName: string
  branch: string
  totalFiles: string
  score: number
  verdict: string
  avgKb: string
  maxDepth: number
  counts: Record<ZoneId, number>
  roast: string
  tiles: PreviewTile[]
}

const PREVIEW_DATA: PreviewDataset[] = [
  {
    id: 'react',
    fullName: 'facebook/react',
    branch: 'main',
    totalFiles: '7,173',
    score: 51,
    verdict: 'Needs Feng Shui',
    avgKb: '4.2 KB',
    maxDepth: 10,
    counts: { loft: 1821, corporate: 444, traffic: 255, bunker: 4653 },
    roast:
      'Deepest file lives at depth 10 (compiler/.../conditional-call-chain.expect.md) — even Swiggy refuses entry.',
    tiles: [
      { path: 'fixtures/attribute-behavior/AttributeTableSnapshot.md', label: 'AttributeTableSnapshot.md', size: '697 KB', depth: 2, zone: 'traffic', area: 'col-span-4 row-span-3' },
      { path: 'packages/react-dom/src/__tests__/ReactDOMFloat-test.js', label: 'ReactDOMFloat-test.js', size: '321 KB', depth: 4, zone: 'traffic', area: 'col-span-3 row-span-2' },
      { path: 'compiler/crates/react_compiler_hir/src/hir/build_hir.rs', label: 'build_hir.rs', size: '315 KB', depth: 4, zone: 'traffic', area: 'col-span-3 row-span-2' },
      { path: 'packages/react-reconciler/src/ReactFiberWorkLoop.js', label: 'WorkLoop.js', size: '188 KB', depth: 3, zone: 'bunker', area: 'col-span-2 row-span-2' },
      { path: 'packages/react-devtools-shared/src/backend/renderer.js', label: 'renderer.js', size: '278 KB', depth: 5, zone: 'bunker', area: 'col-span-3 row-span-1' },
      { path: 'packages/react/src/ReactHooks.js', label: 'ReactHooks.js', size: '11.4 KB', depth: 2, zone: 'corporate', area: 'col-span-2 row-span-1' },
      { path: 'packages/scheduler/src/forks/Scheduler.js', label: 'Scheduler.js', size: '16.2 KB', depth: 3, zone: 'corporate', area: 'col-span-2 row-span-1' },
      { path: 'packages/react/index.js', label: 'index.js', size: '0.9 KB', depth: 1, zone: 'loft', area: 'col-span-1 row-span-1' },
    ],
  },
  {
    id: 'lodash',
    fullName: 'lodash/lodash',
    branch: 'main',
    totalFiles: '99',
    score: 46,
    verdict: 'Pure Silk Board Chaos',
    avgKb: '41.8 KB',
    maxDepth: 4,
    counts: { loft: 59, corporate: 20, traffic: 20, bunker: 0 },
    roast:
      'firebug-lite-debug.js is 938 KB and you have 20 bloated files (> 20 KB) — Friday 6:30 PM at Silk Board.',
    tiles: [
      { path: 'vendor/firebug-lite/src/firebug-lite-debug.js', label: 'firebug-lite-debug.js', size: '938 KB', depth: 3, zone: 'traffic', area: 'col-span-5 row-span-3' },
      { path: 'dist/lodash.js', label: 'dist/lodash.js', size: '533 KB', depth: 1, zone: 'traffic', area: 'col-span-4 row-span-2' },
      { path: 'test/test.js', label: 'test/test.js', size: '482 KB', depth: 1, zone: 'traffic', area: 'col-span-3 row-span-2' },
      { path: 'lodash.js', label: 'lodash.js', size: '533 KB', depth: 0, zone: 'traffic', area: 'col-span-3 row-span-1' },
      { path: 'fp/_mapping.js', label: '_mapping.js', size: '13.2 KB', depth: 1, zone: 'corporate', area: 'col-span-2 row-span-1' },
      { path: 'lib/common/file.js', label: 'file.js', size: '4.1 KB', depth: 2, zone: 'loft', area: 'col-span-1 row-span-1' },
      { path: 'lib/fp/template.js', label: 'template.js', size: '2.4 KB', depth: 2, zone: 'loft', area: 'col-span-1 row-span-1' },
    ],
  },
  {
    id: 'nextjs',
    fullName: 'vercel/next.js',
    branch: 'canary',
    totalFiles: '14,200+',
    score: 62,
    verdict: 'Needs Feng Shui',
    avgKb: '5.8 KB',
    maxDepth: 11,
    counts: { loft: 6410, corporate: 1920, traffic: 410, bunker: 5460 },
    roast:
      'Clean startup lofts at the surface, deep app-router bunkers underneath. Balanced chaos at monorepo scale.',
    tiles: [
      { path: 'packages/next/src/server/next-server.ts', label: 'next-server.ts', size: '94 KB', depth: 4, zone: 'traffic', area: 'col-span-4 row-span-2' },
      { path: 'packages/next/src/shared/lib/router/utils/resolve.ts', label: 'resolve.ts', size: '19.4 KB', depth: 6, zone: 'bunker', area: 'col-span-3 row-span-2' },
      { path: 'packages/next/src/client/app-index.tsx', label: 'app-index.tsx', size: '16.8 KB', depth: 4, zone: 'corporate', area: 'col-span-3 row-span-2' },
      { path: 'packages/next/src/client/link.tsx', label: 'link.tsx', size: '14.2 KB', depth: 3, zone: 'corporate', area: 'col-span-2 row-span-2' },
      { path: 'packages/next/src/build/webpack-config.ts', label: 'webpack-config.ts', size: '82 KB', depth: 3, zone: 'traffic', area: 'col-span-4 row-span-1' },
      { path: 'packages/next/src/server/app-render/entry.ts', label: 'entry.ts', size: '24 KB', depth: 5, zone: 'bunker', area: 'col-span-3 row-span-1' },
      { path: 'packages/next/src/export/index.ts', label: 'export/index.ts', size: '12.6 KB', depth: 3, zone: 'corporate', area: 'col-span-2 row-span-1' },
      { path: 'packages/next/src/client/head.tsx', label: 'head.tsx', size: '3.2 KB', depth: 3, zone: 'loft', area: 'col-span-2 row-span-1' },
      { path: 'packages/next/src/lib/is-error.ts', label: 'is-error.ts', size: '0.8 KB', depth: 3, zone: 'loft', area: 'col-span-1 row-span-1' },
    ],
  },
]

const TONE_DOT: Record<string, string> = {
  emerald: '#10B981',
  gold: '#F59E0B',
  crimson: '#EF4444',
}

function getScoreDot(score: number): string {
  if (score >= 80) return TONE_DOT.emerald
  if (score >= 50) return TONE_DOT.gold
  return TONE_DOT.crimson
}

export function ProductPreviewFrame({
  onLaunchRepo,
}: ProductPreviewFrameProps) {
  const [repoId, setRepoId] = useState('react')
  const [filterZone, setFilterZone] = useState<ZoneId | null>(null)
  const [activeTile, setActiveTile] = useState<PreviewTile | null>(null)

  const frameRef = useRef<HTMLDivElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'center center'],
  })
  const scale = useTransform(scrollYProgress, [0, 1], [0.965, 1])
  const y = useTransform(scrollYProgress, [0, 1], [24, 0])

  const active =
    PREVIEW_DATA.find((item) => item.id === repoId) ?? PREVIEW_DATA[0]
  const inspected = activeTile ?? active.tiles[0]
  const scoreColor = getScoreDot(active.score)

  return (
    <motion.div
      ref={frameRef}
      style={{ scale, y }}
      className="relative mx-auto w-full"
    >
      <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0E0E11] shadow-[0_32px_90px_rgba(0,0,0,0.65)]">
        {/* Minimal Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#121216] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
            </div>
            <span className="hidden h-3.5 w-px bg-white/[0.08] sm:block" />
            <span className="font-mono text-[11px] text-zinc-500">
              codenagri.app
              <span className="text-zinc-300">/{active.fullName}</span>
            </span>
          </div>

          {/* Crisp Repo Switcher Tabs */}
          <div className="flex items-center gap-1">
            {PREVIEW_DATA.map((repo) => {
              const selected = repo.id === active.id
              return (
                <button
                  key={repo.id}
                  type="button"
                  onClick={() => {
                    setRepoId(repo.id)
                    setFilterZone(null)
                    setActiveTile(null)
                  }}
                  className={`relative cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    selected
                      ? 'text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="preview-repo-tab"
                      transition={{
                        type: 'spring',
                        stiffness: 460,
                        damping: 36,
                      }}
                      className="absolute inset-0 rounded-md border border-white/[0.1] bg-white/[0.06]"
                    />
                  )}
                  <span className="relative z-10">{repo.id}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Interactive 2-Pane Interior */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Rail — Score + Clickable Zone Filters */}
          <div className="flex flex-col justify-between border-b border-white/[0.08] p-5 lg:col-span-3 lg:border-r lg:border-b-0">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">
                  Vastu Score
                </span>
                <span className="font-mono text-[10px] text-zinc-600">
                  {active.branch}
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-1.5">
                <NumberFlow
                  value={active.score}
                  className="font-mono text-4xl font-semibold tracking-tight text-zinc-50"
                />
                <span className="font-mono text-sm text-zinc-500">/100</span>
              </div>

              <div className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-zinc-300">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: scoreColor }}
                />
                <span>{active.verdict}</span>
              </div>

              {/* Quick Mono Stats */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4 text-xs">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                    Avg size
                  </span>
                  <span className="mt-0.5 block font-mono text-zinc-200">
                    {active.avgKb}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                    Max depth
                  </span>
                  <span className="mt-0.5 block font-mono text-zinc-200">
                    {active.maxDepth} levels
                  </span>
                </div>
              </div>

              {/* Clickable Zone Breakdown Filter List */}
              <div className="mt-5 space-y-1 border-t border-white/[0.06] pt-4">
                <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
                  <span>Zones (click to filter)</span>
                  {filterZone && (
                    <button
                      type="button"
                      onClick={() => setFilterZone(null)}
                      className="cursor-pointer normal-case tracking-normal text-zinc-400 hover:text-zinc-100"
                    >
                      Reset
                    </button>
                  )}
                </div>
                {ZONE_ORDER.map((zoneId) => {
                  const meta = ZONE_META[zoneId]
                  const isSelected = filterZone === zoneId
                  const dimmed = filterZone !== null && !isSelected
                  return (
                    <button
                      key={zoneId}
                      type="button"
                      onClick={() =>
                        setFilterZone(isSelected ? null : zoneId)
                      }
                      className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition ${
                        isSelected
                          ? 'bg-white/[0.08] text-zinc-50'
                          : dimmed
                            ? 'text-zinc-600 hover:bg-white/[0.03] hover:text-zinc-300'
                            : 'text-zinc-300 hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-[2px]"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>{meta.shortLabel}</span>
                      </span>
                      <NumberFlow
                        value={active.counts[zoneId]}
                        className="font-mono text-[11px] text-zinc-400"
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLaunchRepo(active.fullName)}
              className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#09090B] transition hover:bg-zinc-200 active:scale-[0.98]"
            >
              <span>Open full audit</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Main Interactive Treemap Preview Stage */}
          <div className="flex flex-col p-5 lg:col-span-9">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
              <span className="font-mono">
                {active.totalFiles} source files surveyed · interactive preview
              </span>
              <span className="hidden sm:inline">
                Hover or click any plot to inspect
              </span>
            </div>

            {/* Proportional Grid Canvas */}
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0.25 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.2 }}
                className="grid h-[290px] grid-cols-12 grid-rows-3 gap-[3px] rounded-xl border border-white/[0.06] bg-[#09090B] p-1.5 sm:h-[320px]"
              >
                {active.tiles.map((tile) => {
                  const meta = ZONE_META[tile.zone]
                  const isDimmed =
                    filterZone !== null && tile.zone !== filterZone
                  const isSelected = inspected.path === tile.path
                  return (
                    <button
                      key={tile.path}
                      type="button"
                      onMouseEnter={() => setActiveTile(tile)}
                      onClick={() => setActiveTile(tile)}
                      className={`${tile.area} group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[6px] p-2 text-left transition-all duration-150 ${
                        isSelected ? 'ring-1 ring-white/80' : ''
                      }`}
                      style={{
                        backgroundColor: isDimmed ? `${meta.color}24` : meta.color,
                        opacity: isDimmed ? 0.5 : 0.92,
                      }}
                    >
                      <span
                        className={`truncate font-mono text-[10px] font-medium leading-none ${
                          tile.zone === 'bunker'
                            ? 'text-zinc-100'
                            : 'text-zinc-950/90'
                        }`}
                      >
                        {tile.label}
                      </span>
                      <span
                        className={`font-mono text-[9px] leading-none opacity-80 ${
                          tile.zone === 'bunker'
                            ? 'text-zinc-300'
                            : 'text-zinc-950/75'
                        }`}
                      >
                        {tile.size}
                      </span>
                    </button>
                  )
                })}
              </motion.div>
            </AnimatePresence>

            {/* Live Selected Tile Inspector Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3.5 py-2 font-mono text-[11px]">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: ZONE_META[inspected.zone].color }}
                />
                <span className="truncate text-zinc-200">{inspected.path}</span>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-zinc-400">
                <span>{inspected.size}</span>
                <span>depth {inspected.depth}</span>
                <span className="hidden text-zinc-300 sm:inline">
                  {ZONE_META[inspected.zone].label}
                </span>
              </div>
            </div>

            {/* Quiet Sample Roast Line */}
            <p className="mt-3 border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-zinc-400">
              <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Sample audit note
              </span>
              &ldquo;{active.roast}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
