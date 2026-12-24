import { useMemo, useState } from 'react'
import { Command } from 'cmdk'
import {
  Activity,
  BarChart3,
  Clock,
  Code2,
  Download,
  FileCode2,
  Flame,
  FolderTree,
  Link2,
  Map as MapIcon,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Table2,
  X,
} from 'lucide-react'
import type {
  DeveloperAnalysis,
  FileEntry,
  ProfileTemplateId,
  ProfileWorkspaceTab,
  RecentAudit,
  RepoAnalysis,
  WorkspaceTab,
} from '../types/repo'
import { ZONE_META, formatKb } from '../lib/zones'
import { PROFILE_TEMPLATES } from './templates/templateUtils'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  analysis: RepoAnalysis | null
  profileAnalysis?: DeveloperAnalysis | null
  recentAudits: RecentAudit[]
  roastOpen: boolean
  onSelectRepo: (repo: string) => void
  onSelectFile: (file: FileEntry) => void
  onSwitchTab: (tab: WorkspaceTab) => void
  onSwitchProfileTab?: (tab: ProfileWorkspaceTab) => void
  onSelectTemplate?: (template: ProfileTemplateId) => void
  onExportProfileCard?: () => void
  onRunDeepScan?: () => void
  onToggleRoast: () => void
  onCopyShareLink: () => void
  onClearZoneFilter: () => void
}

const PRESETS = ['Sarthak702-droid', 'torvalds', 'facebook/react', 'lodash/lodash'] as const
const MAX_FILE_RESULTS = 40

export function CommandPalette({
  open,
  onOpenChange,
  analysis,
  profileAnalysis = null,
  recentAudits,
  roastOpen,
  onSelectRepo,
  onSelectFile,
  onSwitchTab,
  onSwitchProfileTab,
  onSelectTemplate,
  onExportProfileCard,
  onRunDeepScan,
  onToggleRoast,
  onCopyShareLink,
  onClearZoneFilter,
}: CommandPaletteProps) {
  const [search, setSearch] = useState('')

  const needle = search.trim().toLowerCase()

  const matchingFiles = useMemo(() => {
    if (!analysis) return []
    if (!needle) {
      return analysis.files.slice(0, 12)
    }
    const matches: FileEntry[] = []
    for (const file of analysis.files) {
      if (file.path.toLowerCase().includes(needle)) {
        matches.push(file)
        if (matches.length >= MAX_FILE_RESULTS) break
      }
    }
    return matches
  }, [analysis, needle])

  const matchesText = (text: string) =>
    !needle || text.toLowerCase().includes(needle)

  const filteredRecent = useMemo(
    () => recentAudits.filter((item) => !needle || item.fullName.toLowerCase().includes(needle)),
    [recentAudits, needle],
  )

  const filteredPresets = useMemo(
    () => PRESETS.filter((preset) => !needle || preset.toLowerCase().includes(needle)),
    [needle],
  )

  const deepestFile = useMemo(() => {
    if (!analysis?.vastu.deepestPath) return null
    return (
      analysis.files.find((f) => f.path === analysis.vastu.deepestPath) ?? null
    )
  }, [analysis])

  const hasAnyMatchingAction =
    Boolean(analysis) &&
    (matchesText('view tech-park map treemap sunburst') ||
      matchesText('view analytics charts histogram offenders') ||
      matchesText('browse all files explorer table') ||
      matchesText('share story card png whatsapp instagram') ||
      matchesText('roast architecture hide reveal toggle') ||
      (Boolean(analysis?.vastu.largestFile) &&
        matchesText(`largest plot ${analysis?.vastu.largestFile?.name ?? ''}`)) ||
      (Boolean(deepestFile) &&
        matchesText(`deepest bunker ${deepestFile?.name ?? ''}`)) ||
      matchesText('copy shareable deep link url') ||
      matchesText('clear active zone filter reset spotlight'))

  const runAndClose = (action: () => void) => {
    action()
    setSearch('')
    onOpenChange(false)
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setSearch('')
        onOpenChange(next)
      }}
      label="CodeNagri Command Palette"
      shouldFilter={false}
      overlayClassName="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
      contentClassName="fixed top-[14vh] left-1/2 z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-white/15 bg-[#0C0C0F]/95 shadow-2xl backdrop-blur-xl"
    >
      {/* Search Header */}
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-emerald-400" />
        <Command.Input
          value={search}
          onValueChange={setSearch}
          placeholder={
            analysis
              ? `Search ${analysis.totalFiles.toLocaleString()} files or jump to an action...`
              : profileAnalysis
                ? `Search @${profileAnalysis.profile.login}'s repos, templates, or actions...`
                : 'Enter a GitHub username, preset repo, or recent audit...'
          }
          className="w-full bg-transparent font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close command palette"
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/10 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <Command.List className="dark-scroll max-h-[58vh] overflow-y-auto p-2">
        <Command.Empty className="py-8 text-center text-xs text-zinc-500">
          No matching files or actions.
        </Command.Empty>

        {/* When searching, prioritize matching repository files right at the top */}
        {analysis && needle && matchingFiles.length > 0 && (
          <Command.Group
            heading={`Matching Files (${matchingFiles.length}${matchingFiles.length >= MAX_FILE_RESULTS ? '+' : ''})`}
          >
            {matchingFiles.map((file) => {
              const meta = ZONE_META[file.zone]
              return (
                <Command.Item
                  key={file.path}
                  value={file.path}
                  onSelect={() => runAndClose(() => onSelectFile(file))}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px]">
                    {file.path}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                    d{file.depth}
                  </span>
                  <span className="w-16 shrink-0 text-right font-mono text-[10px] text-zinc-300">
                    {formatKb(file.sizeBytes)}
                  </span>
                </Command.Item>
              )
            })}
          </Command.Group>
        )}

        {/* Profile Actions */}
        {profileAnalysis && !analysis && (
          <>
            <Command.Group heading="Profile Studio">
              {onSwitchProfileTab && matchesText('templates studio card png export') && (
                <Command.Item
                  value="profile-tab-templates"
                  onSelect={() => runAndClose(() => onSwitchProfileTab('templates'))}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="flex-1">Open Templates Studio</span>
                  <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">1</kbd>
                </Command.Item>
              )}
              {onSwitchProfileTab && matchesText('languages work projects treemap') && (
                <Command.Item
                  value="profile-tab-languages"
                  onSelect={() => runAndClose(() => onSwitchProfileTab('languages'))}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <Code2 className="h-3.5 w-3.5 text-blue-400" />
                  <span className="flex-1">Languages &amp; Shipped Work</span>
                  <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">2</kbd>
                </Command.Item>
              )}
              {onSwitchProfileTab && matchesText('commits kpis activity pulse') && (
                <Command.Item
                  value="profile-tab-commits"
                  onSelect={() => runAndClose(() => onSwitchProfileTab('commits'))}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <Activity className="h-3.5 w-3.5 text-amber-400" />
                  <span className="flex-1">Commits &amp; KPIs</span>
                  <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">3</kbd>
                </Command.Item>
              )}
              {onExportProfileCard && matchesText('download export png card image') && (
                <Command.Item
                  value="profile-export-png"
                  onSelect={() => runAndClose(onExportProfileCard)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="flex-1">Export Current Template (2× PNG)</span>
                </Command.Item>
              )}
              {onRunDeepScan && !profileAnalysis.deepScanCompleted && matchesText('deep commit scan fetch history') && (
                <Command.Item
                  value="profile-deep-scan"
                  onSelect={() => runAndClose(onRunDeepScan)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
                  <span className="flex-1">Run Deep Commit Scan (+6 calls)</span>
                </Command.Item>
              )}
              {matchesText('copy shareable link url') && (
                <Command.Item
                  value="profile-copy-link"
                  onSelect={() => runAndClose(onCopyShareLink)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <Link2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="flex-1">Copy Profile Share Link</span>
                </Command.Item>
              )}
            </Command.Group>

            {onSelectTemplate && (
              <Command.Group heading="Switch Template">
                {PROFILE_TEMPLATES.filter((t) => matchesText(`${t.name} ${t.subtitle} template`)).map((tpl) => (
                  <Command.Item
                    key={tpl.id}
                    value={`template-${tpl.id}`}
                    onSelect={() =>
                      runAndClose(() => {
                        onSelectTemplate(tpl.id)
                        onSwitchProfileTab?.('templates')
                      })
                    }
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-sm border border-white/20"
                      style={{ backgroundColor: tpl.swatchAccent }}
                    />
                    <span className="flex-1">{tpl.name}</span>
                    <span className="text-[10px] text-zinc-500">{tpl.subtitle}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </>
        )}

        {/* Actions */}
        {analysis && hasAnyMatchingAction && (
          <Command.Group heading="Quick Actions">
            {matchesText('view tech-park map treemap sunburst') && (
            <Command.Item
              value="tab-map"
              onSelect={() => runAndClose(() => onSwitchTab('map'))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <MapIcon className="h-3.5 w-3.5 text-emerald-400" />
              <span className="flex-1">View Tech-Park Map</span>
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                1
              </kbd>
            </Command.Item>
            )}

            {matchesText('view analytics charts histogram offenders') && (
            <Command.Item
              value="tab-analytics"
              onSelect={() => runAndClose(() => onSwitchTab('analytics'))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
              <span className="flex-1">View Analytics Charts</span>
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                2
              </kbd>
            </Command.Item>
            )}

            {matchesText('browse all files explorer table') && (
            <Command.Item
              value="tab-explorer"
              onSelect={() => runAndClose(() => onSwitchTab('explorer'))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <Table2 className="h-3.5 w-3.5 text-zinc-300" />
              <span className="flex-1">
                Browse All {analysis.totalFiles.toLocaleString()} Files
              </span>
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                3
              </kbd>
            </Command.Item>
            )}

            {matchesText('share story card png whatsapp instagram') && (
            <Command.Item
              value="tab-card"
              onSelect={() => runAndClose(() => onSwitchTab('card'))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <Share2 className="h-3.5 w-3.5 text-[#D4FF00]" />
              <span className="flex-1">Open 9:16 Share Story Card</span>
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                4
              </kbd>
            </Command.Item>
            )}

            {matchesText('roast architecture hide reveal toggle') && (
            <Command.Item
              value="toggle-roast"
              onSelect={() => runAndClose(onToggleRoast)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="flex-1">
                {roastOpen ? 'Hide' : 'Reveal'} Architecture Roast
              </span>
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                R
              </kbd>
            </Command.Item>
            )}

            {analysis.vastu.largestFile && matchesText(`largest plot ${analysis.vastu.largestFile.name}`) && (
              <Command.Item
                value="inspect-largest"
                onSelect={() =>
                  runAndClose(() => {
                    if (analysis.vastu.largestFile) {
                      onSelectFile(analysis.vastu.largestFile)
                    }
                  })
                }
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
              >
                <FileCode2 className="h-3.5 w-3.5 text-red-400" />
                <span className="flex-1 truncate">
                  Inspect Largest Plot: {analysis.vastu.largestFile.name}
                </span>
                <span className="font-mono text-[10px] text-red-300">
                  {formatKb(analysis.vastu.largestFile.sizeBytes)}
                </span>
              </Command.Item>
            )}

            {deepestFile && matchesText(`deepest bunker ${deepestFile.name}`) && (
              <Command.Item
                value="inspect-deepest"
                onSelect={() => runAndClose(() => onSelectFile(deepestFile))}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
              >
                <FolderTree className="h-3.5 w-3.5 text-zinc-400" />
                <span className="flex-1 truncate">
                  Inspect Deepest Bunker: {deepestFile.name}
                </span>
                <span className="font-mono text-[10px] text-zinc-400">
                  Depth {deepestFile.depth}
                </span>
              </Command.Item>
            )}

            {matchesText('copy shareable deep link url') && (
            <Command.Item
              value="copy-share-link"
              onSelect={() => runAndClose(onCopyShareLink)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <Link2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="flex-1">Copy Shareable Deep Link</span>
            </Command.Item>
            )}

            {matchesText('clear active zone filter reset spotlight') && (
            <Command.Item
              value="clear-filter"
              onSelect={() => runAndClose(onClearZoneFilter)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
            >
              <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
              <span className="flex-1">Clear Active Zone Filter</span>
            </Command.Item>
            )}
          </Command.Group>
        )}

        {/* Default largest files list when input is empty */}
        {analysis && !needle && matchingFiles.length > 0 && (
          <Command.Group heading="Largest Files">
            {matchingFiles.map((file) => {
              const meta = ZONE_META[file.zone]
              return (
                <Command.Item
                  key={file.path}
                  value={file.path}
                  onSelect={() => runAndClose(() => onSelectFile(file))}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px]">
                    {file.path}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                    d{file.depth}
                  </span>
                  <span className="w-16 shrink-0 text-right font-mono text-[10px] text-zinc-300">
                    {formatKb(file.sizeBytes)}
                  </span>
                </Command.Item>
              )
            })}
          </Command.Group>
        )}

        {/* Recent Audits */}
        {filteredRecent.length > 0 && (
          <Command.Group heading="Recent Audits">
            {filteredRecent.map((item) => (
              <Command.Item
                key={`recent-${item.fullName}`}
                value={`recent ${item.fullName}`}
                onSelect={() => runAndClose(() => onSelectRepo(item.fullName))}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
              >
                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                <span className="flex-1 font-mono">{item.fullName}</span>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{
                    color:
                      item.verdictTone === 'emerald'
                        ? '#34D399'
                        : item.verdictTone === 'gold'
                          ? '#FBBF24'
                          : '#F87171',
                  }}
                >
                  {item.score}
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        )}

        {/* Presets */}
        {filteredPresets.length > 0 && (
          <Command.Group heading="Preset Tech Parks">
            {filteredPresets.map((preset) => (
              <Command.Item
                key={`preset-${preset}`}
                value={`preset ${preset}`}
                onSelect={() => runAndClose(() => onSelectRepo(preset))}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-200 transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span className="flex-1 font-mono">{preset}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>

      {/* Footer Hints */}
      <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-4 py-2 text-[10px] text-zinc-500">
        <div className="flex items-center gap-3">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>Esc Close</span>
        </div>
        <span className="font-mono">CodeNagri ⌘K</span>
      </div>
    </Command.Dialog>
  )
}
