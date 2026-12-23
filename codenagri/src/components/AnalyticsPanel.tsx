import { useMemo } from 'react'
import { ResponsiveBar } from '@nivo/bar'
import { BarChart3, Flame, Layers } from 'lucide-react'
import type { FileEntry, RepoAnalysis, ZoneId } from '../types/repo'
import { ZONE_META, ZONE_ORDER, formatKb } from '../lib/zones'
import { SpotlightCard } from './SpotlightCard'

interface AnalyticsPanelProps {
  analysis: RepoAnalysis
  activeZone: ZoneId | null
  onSelectZone: (zone: ZoneId | null) => void
  onInspectFile: (file: FileEntry) => void
}

const BAR_THEME = {
  background: 'transparent',
  text: {
    fontSize: 11,
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    fill: '#A1A1AA',
  },
  axis: {
    ticks: {
      text: {
        fill: '#A1A1AA',
        fontSize: 11,
      },
    },
    legend: {
      text: {
        fill: '#71717A',
        fontSize: 11,
      },
    },
  },
  grid: {
    line: {
      stroke: 'rgba(255, 255, 255, 0.06)',
      strokeWidth: 1,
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

export function AnalyticsPanel({
  analysis,
  activeZone,
  onSelectZone,
  onInspectFile,
}: AnalyticsPanelProps) {
  const depthData = useMemo(() => {
    const counts = new Map<number, number>()
    let maxD = 0
    for (const file of analysis.files) {
      if (activeZone && file.zone !== activeZone) continue
      counts.set(file.depth, (counts.get(file.depth) ?? 0) + 1)
      if (file.depth > maxD) maxD = file.depth
    }

    const rows: Array<{
      depth: string
      depthNum: number
      files: number
      color: string
    }> = []

    for (let d = 0; d <= Math.min(maxD, 14); d += 1) {
      rows.push({
        depth: `d${d}`,
        depthNum: d,
        files: counts.get(d) ?? 0,
        color: d >= 5 ? '#52525B' : d >= 3 ? '#F59E0B' : '#10B981',
      })
    }
    return rows
  }, [analysis.files, activeZone])

  const { topOffenders, offenderMap } = useMemo(() => {
    const filtered = activeZone
      ? analysis.files.filter((f) => f.zone === activeZone)
      : analysis.files
    const slice = filtered.slice(0, 10).reverse()
    const map = new Map<string, FileEntry>()
    const rows = slice.map((file) => {
      map.set(file.path, file)
      return {
        id: file.path,
        kb: Number(file.sizeKb.toFixed(1)),
        color: file.color,
      }
    })
    return { topOffenders: rows, offenderMap: map }
  }, [analysis.files, activeZone])

  const totalZoneFiles = analysis.totalFiles || 1

  return (
    <div className="flex flex-col gap-5">
      {/* Proportional Zone Share Bar */}
      <SpotlightCard className="rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100 sm:text-base">
              Campus Zone Composition
            </h2>
          </div>
          <span className="text-xs text-zinc-400">
            Click any segment to spotlight across charts &amp; explorer
          </span>
        </div>

        <div className="flex h-7 w-full overflow-hidden rounded-xl border border-white/10 bg-black/40 p-0.5">
          {ZONE_ORDER.map((zoneId) => {
            const count = analysis.vastu.zoneCounts[zoneId]
            if (count === 0) return null
            const meta = ZONE_META[zoneId]
            const pct = (count / totalZoneFiles) * 100
            const isSelected = activeZone === zoneId
            const dimmed = activeZone !== null && !isSelected

            return (
              <button
                key={zoneId}
                type="button"
                onClick={() => onSelectZone(isSelected ? null : zoneId)}
                style={{
                  width: `${pct}%`,
                  backgroundColor: meta.color,
                  opacity: dimmed ? 0.25 : 0.92,
                }}
                title={`${meta.label}: ${count.toLocaleString()} files (${pct.toFixed(1)}%)`}
                className="flex h-full min-w-[6px] cursor-pointer items-center justify-center transition-opacity first:rounded-l-lg last:rounded-r-lg hover:opacity-100"
              >
                {pct >= 11 && (
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      zoneId === 'bunker' ? 'text-zinc-100' : 'text-zinc-950'
                    }`}
                  >
                    {Math.round(pct)}%
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
          {ZONE_ORDER.map((zoneId) => {
            const meta = ZONE_META[zoneId]
            const count = analysis.vastu.zoneCounts[zoneId]
            const pct = ((count / totalZoneFiles) * 100).toFixed(1)
            return (
              <button
                key={zoneId}
                type="button"
                onClick={() =>
                  onSelectZone(activeZone === zoneId ? null : zoneId)
                }
                className={`inline-flex cursor-pointer items-center gap-1.5 transition ${
                  activeZone && activeZone !== zoneId
                    ? 'opacity-45 hover:opacity-100'
                    : 'opacity-100'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: meta.color }}
                />
                <span className="text-zinc-300">{meta.shortLabel}</span>
                <span className="font-mono text-zinc-500">{pct}%</span>
              </button>
            )
          })}
        </div>
      </SpotlightCard>

      {/* Two-Column Interactive Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Depth Distribution Histogram */}
        <SpotlightCard className="rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">
                Folder Depth Distribution
              </h3>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
              d5+ = Bunkers
            </span>
          </div>

          <div className="h-[310px] w-full">
            {depthData.length > 0 ? (
              <ResponsiveBar
                data={depthData}
                keys={['files']}
                indexBy="depth"
                margin={{ top: 12, right: 16, bottom: 38, left: 48 }}
                padding={0.32}
                valueScale={{ type: 'linear' }}
                indexScale={{ type: 'band', round: true }}
                colors={({ data }) => data.color}
                borderRadius={6}
                enableLabel={false}
                axisBottom={{
                  tickSize: 0,
                  tickPadding: 8,
                  legend: 'Folder Nesting Depth',
                  legendPosition: 'middle',
                  legendOffset: 30,
                }}
                axisLeft={{
                  tickSize: 0,
                  tickPadding: 8,
                  legend: 'Files',
                  legendPosition: 'middle',
                  legendOffset: -40,
                }}
                animate={true}
                motionConfig="gentle"
                theme={BAR_THEME}
                tooltip={({ data }) => (
                  <div className="rounded-xl border border-white/15 bg-[#09090B]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
                    <p className="font-mono font-semibold text-zinc-100">
                      Depth {data.depthNum}
                      {data.depthNum >= 5 ? ' · /utils Bunker' : ''}
                    </p>
                    <p className="mt-0.5 font-mono text-zinc-300">
                      {data.files.toLocaleString()} source files
                    </p>
                  </div>
                )}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                No files match the current zone filter.
              </div>
            )}
          </div>
        </SpotlightCard>

        {/* Top 10 Largest Offenders */}
        <SpotlightCard className="rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-red-400" />
              <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">
                Top 10 Silk Board Offenders
              </h3>
            </div>
            <span className="text-[11px] text-zinc-500">
              Click a bar to inspect
            </span>
          </div>

          <div className="h-[310px] w-full">
            {topOffenders.length > 0 ? (
              <ResponsiveBar
                data={topOffenders}
                keys={['kb']}
                indexBy="id"
                layout="horizontal"
                margin={{ top: 8, right: 20, bottom: 38, left: 128 }}
                padding={0.3}
                valueScale={{ type: 'linear' }}
                indexScale={{ type: 'band', round: true }}
                colors={({ data }) => data.color}
                borderRadius={6}
                enableLabel={false}
                axisBottom={{
                  tickSize: 0,
                  tickPadding: 8,
                  legend: 'File Size (KB)',
                  legendPosition: 'middle',
                  legendOffset: 30,
                }}
                axisLeft={{
                  tickSize: 0,
                  tickPadding: 8,
                  format: (val) => {
                    const name = String(val).split('/').pop() ?? String(val)
                    return name.length > 16 ? `${name.slice(0, 15)}…` : name
                  },
                }}
                animate={true}
                motionConfig="gentle"
                theme={BAR_THEME}
                onClick={({ data }) => {
                  const found = offenderMap.get(String(data.id))
                  if (found) onInspectFile(found)
                }}
                tooltip={({ data }) => {
                  const found = offenderMap.get(String(data.id))
                  if (!found) return null
                  return (
                    <div className="max-w-xs rounded-xl border border-white/15 bg-[#09090B]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
                      <p className="break-all font-mono font-semibold text-zinc-100">
                        {found.path}
                      </p>
                      <p className="mt-1 font-mono text-zinc-300">
                        {formatKb(found.sizeBytes)} · Depth {found.depth}
                      </p>
                      <p className="mt-1 text-[10px] text-emerald-300/80">
                        Click to open inspector →
                      </p>
                    </div>
                  )
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                No files match the current zone filter.
              </div>
            )}
          </div>
        </SpotlightCard>
      </div>
    </div>
  )
}
