import { Suspense, lazy, useMemo, useState } from 'react'
import { ResponsiveTreeMap } from '@nivo/treemap'
import { motion } from 'framer-motion'

const SunburstChart = lazy(() => import('./SunburstChart'))
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Folder,
  FolderTree,
  HardDrive,
  Info,
  Layers,
  LayoutGrid,
  MousePointerClick,
  Orbit,
  X,
} from 'lucide-react'
import type {
  FileEntry,
  MapMode,
  RepoAnalysis,
  TreemapNode,
  ZoneId,
} from '../types/repo'
import { buildSubtree } from '../lib/github'
import { ZONE_META, ZONE_ORDER, formatKb } from '../lib/zones'
import { SpotlightCard } from './SpotlightCard'

interface TechParkMapProps {
  analysis: RepoAnalysis
  currentFolder: string
  onChangeFolder: (folder: string) => void
  activeZone: ZoneId | null
  onSelectZone: (zone: ZoneId | null) => void
  onInspectFile: (file: FileEntry) => void
}

const CHART_THEME = {
  background: '#09090B',
  text: {
    fontSize: 11,
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    fill: '#E4E4E7',
  },
  labels: {
    text: {
      fontSize: 11,
      fontWeight: 500,
      fontFamily:
        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    },
  },
  tooltip: {
    container: {
      background: 'transparent',
      padding: 0,
      boxShadow: 'none',
      border: 'none',
    },
  },
}

const TREEMAP_MARGIN = { top: 4, right: 4, bottom: 4, left: 4 }
const SUNBURST_MARGIN = { top: 14, right: 14, bottom: 14, left: 14 }

function dimHex(hex: string): string {
  // Blend down for crisp spotlight dimming while preserving subtle hue cues
  if (hex.startsWith('#') && hex.length === 7) {
    return `${hex}28`
  }
  return 'rgba(82, 82, 91, 0.16)'
}

export function TechParkMap({
  analysis,
  currentFolder,
  onChangeFolder,
  activeZone,
  onSelectZone,
  onInspectFile,
}: TechParkMapProps) {
  const [mapMode, setMapMode] = useState<MapMode>('treemap')
  const [leavesOnly, setLeavesOnly] = useState(false)

  const fileLookup = useMemo(() => {
    const map = new Map<string, FileEntry>()
    for (const file of analysis.files) {
      map.set(file.path, file)
    }
    return map
  }, [analysis.files])

  const scoped = useMemo(() => {
    if (!currentFolder) {
      return {
        tree: analysis.tree,
        totalInFolder: analysis.totalFiles,
        renderedInFolder: analysis.renderedFiles,
      }
    }
    return buildSubtree(analysis.metadata.repo, analysis.files, currentFolder, 250)
  }, [analysis, currentFolder])

  const breadcrumbs = currentFolder ? currentFolder.split('/').filter(Boolean) : []
  const isCapped = scoped.renderedInFolder < scoped.totalInFolder

  const handleGoUp = () => {
    if (breadcrumbs.length <= 1) {
      onChangeFolder('')
      return
    }
    onChangeFolder(breadcrumbs.slice(0, -1).join('/'))
  }

  const resolveColor = (
    nodeData: Omit<TreemapNode, 'children'>,
    isLeaf: boolean,
  ): string => {
    if (!isLeaf) {
      return activeZone ? 'rgba(24, 24, 27, 0.85)' : '#18181B'
    }
    const base = nodeData.color ?? '#52525B'
    if (activeZone && nodeData.zone !== activeZone) {
      return dimHex(base)
    }
    return base
  }

  const handleNodeClick = (node: {
    isLeaf?: boolean
    data: Omit<TreemapNode, 'children'>
    id?: string | number
  }) => {
    const d = node.data
    const isLeafNode =
      typeof node.isLeaf === 'boolean' ? node.isLeaf : Boolean(d.sizeBytes !== undefined)

    if (isLeafNode && d.path) {
      const found = fileLookup.get(d.path)
      if (found) {
        onInspectFile(found)
      }
      return
    }

    // Drill into clicked directory node
    if (d.path && d.path !== currentFolder) {
      onChangeFolder(d.path)
    }
  }

  const renderTooltip = (
    d: Omit<TreemapNode, 'children'>,
    value: number,
    isLeaf: boolean,
  ) => {
    if (isLeaf && d.path) {
      const zoneId: ZoneId = d.zone ?? 'loft'
      const meta = ZONE_META[zoneId]
      const sizeBytes = d.sizeBytes ?? value ?? 0
      const depth = d.depth ?? 0
      const dimmed = Boolean(activeZone && zoneId !== activeZone)

      return (
        <div
          className={`max-w-xs rounded-xl border border-white/15 bg-[#09090B]/95 px-3.5 py-2.5 text-left shadow-2xl backdrop-blur-md ${
            dimmed ? 'opacity-75' : ''
          }`}
        >
          <div className="mb-1.5 flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25"
              style={{ backgroundColor: d.color ?? meta.color }}
            />
            <span
              className="text-[11px] font-semibold tracking-wide"
              style={{ color: zoneId === 'bunker' ? '#D4D4D8' : meta.color }}
            >
              {d.zoneLabel ?? meta.label}
            </span>
          </div>
          <p className="break-all font-mono text-xs font-medium text-zinc-100">
            {d.path}
          </p>
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/10 pt-2 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1 font-mono text-zinc-200">
              <HardDrive className="h-3 w-3 text-zinc-500" />
              {formatKb(sizeBytes)}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-zinc-200">
              <FolderTree className="h-3 w-3 text-zinc-500" />
              Depth {depth}
            </span>
          </div>
          <p className="mt-1.5 text-[10px] text-emerald-300/80">
            Click to open Vastu Inspector →
          </p>
        </div>
      )
    }

    const fileCount = d.fileCount
    return (
      <div className="max-w-xs rounded-xl border border-white/15 bg-[#09090B]/95 px-3.5 py-2.5 text-left shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span className="truncate font-mono text-xs font-semibold text-zinc-100">
            {d.name}/
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-zinc-400">
          {typeof fileCount === 'number' && (
            <span className="font-mono text-zinc-200">
              {fileCount.toLocaleString()} {fileCount === 1 ? 'file' : 'files'}
            </span>
          )}
          <span className="font-mono text-zinc-200">
            {formatKb(value ?? 0)} total
          </span>
        </div>
        {d.path && (
          <p className="mt-1.5 text-[10px] text-amber-300/85">
            Click to drill into folder →
          </p>
        )}
      </div>
    )
  }

  return (
    <SpotlightCard
      aria-label="Tech-Park Plot Map"
      className="rounded-2xl p-4 sm:p-5"
    >
      {/* Top Toolbar */}
      <div className="mb-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-zinc-100 sm:text-lg">
            Tech-Park Plot Map
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
            <MousePointerClick className="h-3 w-3 text-emerald-400" />
            Click file to inspect • folder to zoom
          </span>
        </div>

        {/* Mode & Layout Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Treemap vs Sunburst Switcher */}
          <div className="inline-flex items-center rounded-xl border border-white/10 bg-black/30 p-0.5">
            {(
              [
                { id: 'treemap', label: 'Treemap', icon: LayoutGrid },
                { id: 'sunburst', label: 'Sunburst', icon: Orbit },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = mapMode === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMapMode(id)}
                  className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    active ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="map-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#FAFAFA]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{label}</span>
                </button>
              )
            })}
          </div>

          {/* Grouped vs Flat Toggle (Treemap mode) */}
          {mapMode === 'treemap' && (
            <button
              type="button"
              onClick={() => setLeavesOnly((prev) => !prev)}
              aria-pressed={leavesOnly}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                leavesOnly
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]'
              }`}
              title="Toggle nested directory headers to avoid overlapping labels on monorepos"
            >
              <Layers className="h-3.5 w-3.5" />
              {leavesOnly ? 'Flat Plots' : 'Grouped'}
            </button>
          )}
        </div>
      </div>

      {/* Breadcrumbs + Cap/Truncation Notices */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 font-mono text-xs">
          {breadcrumbs.length > 0 && (
            <button
              type="button"
              onClick={handleGoUp}
              className="mr-1 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-[11px] font-sans font-medium text-zinc-200 transition hover:bg-white/10"
            >
              <ArrowLeft className="h-3 w-3" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeFolder('')}
            className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
              breadcrumbs.length === 0
                ? 'bg-emerald-500/15 font-semibold text-emerald-300'
                : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-100'
            }`}
          >
            {analysis.metadata.repo}
          </button>
          {breadcrumbs.map((segment, index) => {
            const folderPath = breadcrumbs.slice(0, index + 1).join('/')
            const isLast = index === breadcrumbs.length - 1
            return (
              <span key={folderPath} className="inline-flex items-center gap-1">
                <ChevronRight className="h-3 w-3 text-zinc-600" />
                <button
                  type="button"
                  onClick={() => onChangeFolder(folderPath)}
                  className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                    isLast
                      ? 'bg-emerald-500/15 font-semibold text-emerald-300'
                      : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-100'
                  }`}
                >
                  {segment}
                </button>
              </span>
            )
          })}
        </div>

        {(isCapped || analysis.truncated) && (
          <div className="flex flex-wrap items-center gap-2">
            {isCapped && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                <Info className="h-3 w-3 shrink-0" />
                Top {scoped.renderedInFolder.toLocaleString()} of{' '}
                {scoped.totalInFolder.toLocaleString()} files
              </span>
            )}
            {analysis.truncated && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                GitHub tree truncated — massive monorepo
              </span>
            )}
          </div>
        )}
      </div>

      {/* Interactive Zone Spotlight Legend */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        {ZONE_ORDER.map((zoneId) => {
          const meta = ZONE_META[zoneId]
          const isSelected = activeZone === zoneId
          const isDimmed = activeZone !== null && !isSelected
          return (
            <button
              key={zoneId}
              type="button"
              onClick={() => onSelectZone(isSelected ? null : zoneId)}
              aria-pressed={isSelected}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                isSelected
                  ? 'border-white/35 bg-white/[0.11] text-white shadow-sm'
                  : isDimmed
                    ? 'border-white/5 bg-white/[0.02] text-zinc-500 opacity-60 hover:opacity-100'
                    : 'border-white/10 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.07]'
              }`}
              title={`Spotlight ${meta.label}`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20"
                style={{ backgroundColor: meta.color }}
              />
              <span className="font-medium">{meta.shortLabel}</span>
              <span className="font-mono text-[10px] text-zinc-400">
                {meta.rule}
              </span>
            </button>
          )
        })}

        {activeZone && (
          <button
            type="button"
            onClick={() => onSelectZone(null)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" />
            Clear spotlight
          </button>
        )}
      </div>

      {/* Fixed-Height Visualization Canvas */}
      <div className="relative h-[520px] w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        {mapMode === 'treemap' ? (
          <ResponsiveTreeMap<TreemapNode>
            key={`treemap-${currentFolder}-${leavesOnly ? 'flat' : 'grouped'}`}
            data={scoped.tree}
            identity="name"
            value="value"
            margin={TREEMAP_MARGIN}
            colors={(node) => resolveColor(node.data, node.isLeaf)}
            leavesOnly={leavesOnly}
            innerPadding={leavesOnly ? 1.5 : 2}
            outerPadding={4}
            borderWidth={1}
            borderColor="#09090B"
            nodeOpacity={0.94}
            enableParentLabel={!leavesOnly}
            parentLabelPosition="top"
            parentLabelPadding={4}
            parentLabelSize={16}
            parentLabelTextColor="#E4E4E7"
            label={(node) => node.data.name}
            labelSkipSize={leavesOnly ? 44 : 58}
            labelTextColor={(node) => {
              if (activeZone && node.data.zone !== activeZone) {
                return 'rgba(244, 244, 245, 0.28)'
              }
              return node.data.zone === 'bunker' ? '#F4F4F5' : '#09090B'
            }}
            animate={false}
            theme={CHART_THEME}
            onClick={(node) =>
              handleNodeClick({
                isLeaf: node.isLeaf,
                data: node.data,
              })
            }
            tooltip={({ node }) =>
              renderTooltip(node.data, node.value ?? 0, node.isLeaf)
            }
          />
        ) : (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                Loading Sunburst view...
              </div>
            }
          >
            <SunburstChart
              chartKey={`sunburst-${currentFolder}`}
              data={scoped.tree}
              margin={SUNBURST_MARGIN}
              theme={CHART_THEME}
              resolveColor={resolveColor}
              onNodeClick={handleNodeClick}
              renderTooltip={renderTooltip}
            />
          </Suspense>
        )}

        {/* Center Info Badge in Sunburst Mode */}
        {mapMode === 'sunburst' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center rounded-full border border-white/10 bg-[#09090B]/85 px-4 py-2 text-center backdrop-blur-md">
              <span className="max-w-[120px] truncate font-mono text-xs font-semibold text-zinc-100">
                {scoped.tree.name}
              </span>
              <span className="font-mono text-[10px] text-zinc-400">
                {scoped.renderedInFolder} plots
              </span>
            </div>
          </div>
        )}
      </div>
    </SpotlightCard>
  )
}
