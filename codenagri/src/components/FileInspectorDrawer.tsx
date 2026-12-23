import { Drawer } from 'vaul'
import { toast } from 'sonner'
import {
  ChevronRight,
  Copy,
  ExternalLink,
  FileCode2,
  FolderOpen,
  FolderTree,
  HardDrive,
  Link2,
  Sparkles,
  X,
} from 'lucide-react'
import type { FileEntry, RepoAnalysis } from '../types/repo'
import {
  ZONE_META,
  buildGitHubBlobUrl,
  formatKb,
  getFilePrescription,
} from '../lib/zones'

interface FileInspectorDrawerProps {
  file: FileEntry | null
  analysis: RepoAnalysis | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDrillToFolder: (folderPath: string) => void
}

async function copyText(text: string, label: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${label} copied`)
  } catch {
    toast.error('Clipboard permission unavailable in this browser')
  }
}

export function FileInspectorDrawer({
  file,
  analysis,
  open,
  onOpenChange,
  onDrillToFolder,
}: FileInspectorDrawerProps) {
  if (!file || !analysis) {
    return null
  }

  const meta = ZONE_META[file.zone]
  const totalBytes = analysis.files.reduce((sum, f) => sum + f.sizeBytes, 0)
  const sharePct = totalBytes > 0 ? (file.sizeBytes / totalBytes) * 100 : 0
  const avgSizeKb = analysis.vastu.avgSizeKb
  const ratioToAvg = avgSizeKb > 0 ? file.sizeKb / avgSizeKb : 1
  const githubUrl = buildGitHubBlobUrl(analysis.metadata, file.path)
  const segments = file.path.split('/').filter(Boolean)
  const parentFolder = segments.length > 1 ? segments.slice(0, -1).join('/') : ''
  const prescription = getFilePrescription(file, avgSizeKb)
  const meterPct = Math.min(100, Math.max(4, (file.sizeKb / 40) * 100))

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Drawer.Content className="fixed right-0 bottom-0 left-0 z-50 mx-auto flex max-h-[88vh] w-full max-w-3xl flex-col rounded-t-3xl border border-b-0 border-white/15 bg-[#0C0C0F] text-zinc-100 shadow-2xl outline-none">
          {/* Drag Handle */}
          <div className="flex shrink-0 items-center justify-center pt-3 pb-2">
            <div className="h-1.5 w-12 rounded-full bg-white/20" />
          </div>

          <div className="dark-scroll overflow-y-auto px-5 pb-7 sm:px-7">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: meta.bgTint,
                      color: file.zone === 'bunker' ? '#E4E4E7' : meta.color,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    {meta.label}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {analysis.metadata.fullName}
                  </span>
                </div>

                <Drawer.Title className="flex items-center gap-2 text-lg font-bold tracking-tight text-white sm:text-xl">
                  <FileCode2
                    className="h-5 w-5 shrink-0"
                    style={{ color: file.zone === 'bunker' ? '#A1A1AA' : meta.color }}
                  />
                  <span className="truncate font-mono">{file.name}</span>
                </Drawer.Title>

                <Drawer.Description className="sr-only">
                  Detailed file Vastu metrics, path breadcrumbs, and quick actions for {file.path}
                </Drawer.Description>

                {/* Interactive Folder Breadcrumbs */}
                <div className="flex flex-wrap items-center gap-1 pt-0.5 font-mono text-xs text-zinc-400">
                  <button
                    type="button"
                    onClick={() => {
                      onDrillToFolder('')
                      onOpenChange(false)
                    }}
                    className="cursor-pointer rounded px-1.5 py-0.5 transition hover:bg-white/10 hover:text-emerald-300"
                  >
                    {analysis.metadata.repo}
                  </button>
                  {segments.slice(0, -1).map((segment, index) => {
                    const folderPath = segments.slice(0, index + 1).join('/')
                    return (
                      <span key={folderPath} className="inline-flex items-center gap-1">
                        <ChevronRight className="h-3 w-3 text-zinc-600" />
                        <button
                          type="button"
                          onClick={() => {
                            onDrillToFolder(folderPath)
                            onOpenChange(false)
                          }}
                          className="cursor-pointer rounded px-1.5 py-0.5 transition hover:bg-white/10 hover:text-emerald-300"
                          title={`Drill map into ${folderPath}/`}
                        >
                          {segment}
                        </button>
                      </span>
                    )
                  })}
                  <span className="inline-flex items-center gap-1">
                    <ChevronRight className="h-3 w-3 text-zinc-600" />
                    <span className="px-1 text-zinc-200">{file.name}</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close inspector drawer"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Key Metrics Grid */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <HardDrive className="h-3.5 w-3.5" />
                  File Size
                </div>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {formatKb(file.sizeBytes)}
                </p>
                <p className="font-mono text-[10px] text-zinc-500">
                  {file.sizeBytes.toLocaleString()} bytes
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <FolderTree className="h-3.5 w-3.5" />
                  Folder Depth
                </div>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {file.depth}
                </p>
                <p className="text-[10px] text-zinc-500">
                  {file.depth >= 5 ? 'In /utils bunker' : 'Healthy depth'}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                <p className="text-[11px] text-zinc-400">Share of Repo</p>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {sharePct >= 0.1 ? `${sharePct.toFixed(1)}%` : '<0.1%'}
                </p>
                <p className="text-[10px] text-zinc-500">of source bytes</p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                <p className="text-[11px] text-zinc-400">vs Repo Avg</p>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {ratioToAvg >= 10
                    ? `${Math.round(ratioToAvg)}×`
                    : `${ratioToAvg.toFixed(1)}×`}
                </p>
                <p className="font-mono text-[10px] text-zinc-500">
                  avg {avgSizeKb.toFixed(1)} KB
                </p>
              </div>
            </div>

            {/* Size Threshold Bar */}
            <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
              <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
                <span>Plot Size Scale (0 → 40+ KB)</span>
                <span className="font-mono text-zinc-200">{formatKb(file.sizeBytes)}</span>
              </div>
              <div className="relative h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
                {/* Threshold markers: 5KB = 12.5%, 20KB = 50% */}
                <span
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 left-[12.5%] z-10 w-px bg-white/30"
                  title="5 KB threshold"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 left-[50%] z-10 w-px bg-white/30"
                  title="20 KB Silk Board threshold"
                />
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${meterPct}%`,
                    backgroundColor: meta.color,
                    boxShadow: `0 0 12px ${meta.color}88`,
                  }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] text-zinc-500">
                <span>0 KB</span>
                <span>5 KB (Loft)</span>
                <span>20 KB (Silk Board)</span>
                <span>40+ KB</span>
              </div>
            </div>

            {/* Vastu Prescription */}
            <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Vastu Prescription
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">
                {prescription}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                Open on GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={() => void copyText(file.path, 'File path')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Path
              </button>

              <button
                type="button"
                onClick={() => void copyText(githubUrl, 'GitHub link')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                <Link2 className="h-3.5 w-3.5" />
                Copy GitHub URL
              </button>

              {parentFolder && (
                <button
                  type="button"
                  onClick={() => {
                    onDrillToFolder(parentFolder)
                    onOpenChange(false)
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Focus Parent Folder
                </button>
              )}
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
