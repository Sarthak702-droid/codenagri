import { useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { toast } from 'sonner'
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Copy,
  ExternalLink,
  Search,
  Table2,
  X,
} from 'lucide-react'
import type { FileEntry, RepoAnalysis, ZoneId } from '../types/repo'
import {
  ZONE_META,
  ZONE_ORDER,
  buildGitHubBlobUrl,
  formatKb,
} from '../lib/zones'
import { SpotlightCard } from './SpotlightCard'

interface FileExplorerProps {
  analysis: RepoAnalysis
  activeZone: ZoneId | null
  onSelectZone: (zone: ZoneId | null) => void
  onInspectFile: (file: FileEntry) => void
}

type SortKey = 'size' | 'depth' | 'path'
type SortDir = 'asc' | 'desc'

export function FileExplorer({
  analysis,
  activeZone,
  onSelectZone,
  onInspectFile,
}: FileExplorerProps) {
  const [filterText, setFilterText] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('size')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const scrollRef = useRef<HTMLDivElement | null>(null)

  const filteredFiles = useMemo(() => {
    const needle = filterText.trim().toLowerCase()
    const base = analysis.files.filter((file) => {
      if (activeZone && file.zone !== activeZone) return false
      if (needle && !file.path.toLowerCase().includes(needle)) return false
      return true
    })

    const sorted = [...base].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'size') {
        cmp = a.sizeBytes - b.sizeBytes
      } else if (sortKey === 'depth') {
        cmp = a.depth - b.depth
      } else {
        cmp = a.path.localeCompare(b.path)
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return sorted
  }, [analysis.files, activeZone, filterText, sortKey, sortDir])

  const virtualizer = useVirtualizer({
    count: filteredFiles.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 10,
  })

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDir(key === 'path' ? 'asc' : 'desc')
  }

  const SortIcon = sortDir === 'asc' ? ArrowUpNarrowWide : ArrowDownWideNarrow

  const handleCopy = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path)
      toast.success('File path copied')
    } catch {
      toast.error('Clipboard permission unavailable')
    }
  }

  return (
    <SpotlightCard
      aria-label="Full Repository File Explorer"
      className="rounded-2xl p-4 sm:p-5"
    >
      {/* Header */}
      <div className="mb-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <Table2 className="h-4 w-4 text-emerald-400" />
          <h2 className="text-base font-semibold tracking-tight text-zinc-100 sm:text-lg">
            Full Repo Explorer
          </h2>
          <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
            {filteredFiles.length.toLocaleString()} /{' '}
            {analysis.totalFiles.toLocaleString()} files
          </span>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter by file path or extension..."
            aria-label="Filter repository files"
            className="w-full rounded-xl border border-white/10 bg-black/35 py-2 pr-8 pl-9 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              aria-label="Clear filter"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-zinc-500 transition hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Zone Chips */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectZone(null)}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            activeZone === null
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
              : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200'
          }`}
        >
          All Zones
        </button>
        {ZONE_ORDER.map((zoneId) => {
          const meta = ZONE_META[zoneId]
          const selected = activeZone === zoneId
          return (
            <button
              key={zoneId}
              type="button"
              onClick={() => onSelectZone(selected ? null : zoneId)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                selected
                  ? 'border-white/35 bg-white/[0.12] text-white'
                  : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              {meta.shortLabel}
            </button>
          )
        })}
      </div>

      {/* Table Header */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        <div className="grid grid-cols-[minmax(0,1fr)_52px_68px_64px] items-center gap-2 border-b border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 sm:grid-cols-[minmax(0,1fr)_136px_80px_92px_68px]">
          <button
            type="button"
            onClick={() => toggleSort('path')}
            className="flex cursor-pointer items-center gap-1 text-left transition hover:text-zinc-100"
          >
            <span>File Path</span>
            {sortKey === 'path' && <SortIcon className="h-3 w-3 text-emerald-400" />}
          </button>

          <span className="hidden sm:block">Zone</span>

          <button
            type="button"
            onClick={() => toggleSort('depth')}
            className="flex cursor-pointer items-center justify-end gap-1 transition hover:text-zinc-100"
          >
            <span>Depth</span>
            {sortKey === 'depth' && <SortIcon className="h-3 w-3 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={() => toggleSort('size')}
            className="flex cursor-pointer items-center justify-end gap-1 transition hover:text-zinc-100"
          >
            <span>Size</span>
            {sortKey === 'size' && <SortIcon className="h-3 w-3 text-emerald-400" />}
          </button>

          <span className="text-right">Actions</span>
        </div>

        {/* Virtualized Scroll Viewport */}
        <div ref={scrollRef} className="dark-scroll h-[460px] overflow-y-auto">
          {filteredFiles.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-zinc-500">
              No files match &ldquo;{filterText}&rdquo; in this zone.
            </div>
          ) : (
            <div
              className="relative w-full"
              style={{ height: `${virtualizer.getTotalSize()}px` }}
            >
              {virtualizer.getVirtualItems().map((row) => {
                const file = filteredFiles[row.index]
                const meta = ZONE_META[file.zone]
                return (
                  <div
                    key={file.path}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${row.size}px`,
                      transform: `translateY(${row.start}px)`,
                    }}
                    className="group grid cursor-pointer grid-cols-[minmax(0,1fr)_52px_68px_64px] items-center gap-2 border-b border-white/[0.04] px-3.5 text-xs transition hover:bg-white/[0.05] sm:grid-cols-[minmax(0,1fr)_136px_80px_92px_68px]"
                    onClick={() => onInspectFile(file)}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="truncate font-mono text-[12px] text-zinc-200 group-hover:text-white">
                        {file.path}
                      </span>
                    </div>

                    <div className="hidden truncate sm:block">
                      <span
                        className="inline-flex items-center rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: meta.bgTint,
                          color: file.zone === 'bunker' ? '#D4D4D8' : meta.color,
                        }}
                      >
                        {meta.shortLabel}
                      </span>
                    </div>

                    <span className="text-right font-mono text-[11px] text-zinc-400">
                      {file.depth}
                    </span>

                    <span className="text-right font-mono text-[11px] font-medium text-zinc-200">
                      {formatKb(file.sizeBytes)}
                    </span>

                    <div
                      className="flex items-center justify-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopy(file.path)}
                        aria-label={`Copy path ${file.path}`}
                        title="Copy path"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition hover:bg-white/10 hover:text-zinc-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <a
                        href={buildGitHubBlobUrl(analysis.metadata, file.path)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${file.path} on GitHub`}
                        title="Open on GitHub"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition hover:bg-white/10 hover:text-emerald-300"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </SpotlightCard>
  )
}
