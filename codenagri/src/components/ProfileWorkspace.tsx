import NumberFlow from '@number-flow/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  Building2,
  Calendar,
  Code2,
  ExternalLink,
  Flame,
  FolderGit2,
  GitCommitHorizontal,
  Link2,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react'
import type {
  DeveloperAnalysis,
  ProfileTemplateId,
  ProfileWorkspaceTab,
  VerdictTone,
} from '../types/repo'
import { SpotlightCard } from './SpotlightCard'
import { ProfileTemplateStudio } from './ProfileTemplateStudio'
import { LanguageWorkLab } from './LanguageWorkLab'
import { CommitPulsePanel } from './CommitPulsePanel'
import { formatShortNumber } from './templates/templateUtils'

interface ProfileWorkspaceProps {
  analysis: DeveloperAnalysis
  activeTab: ProfileWorkspaceTab
  onChangeTab: (tab: ProfileWorkspaceTab) => void
  selectedTemplate: ProfileTemplateId
  onSelectTemplate: (id: ProfileTemplateId) => void
  roastOpen: boolean
  onToggleRoast: () => void
  isDeepScanning: boolean
  onRunDeepScan: () => void
  onCopyShareLink: () => void
  exportTrigger?: number
}

const TONE_STYLES: Record<
  VerdictTone,
  { stroke: string; badge: string; text: string }
> = {
  emerald: {
    stroke: '#10B981',
    badge: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
    text: 'text-emerald-400',
  },
  gold: {
    stroke: '#F59E0B',
    badge: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
    text: 'text-amber-400',
  },
  crimson: {
    stroke: '#EF4444',
    badge: 'border-red-500/35 bg-red-500/15 text-red-300',
    text: 'text-red-400',
  },
}

const TABS: ReadonlyArray<{
  id: ProfileWorkspaceTab
  label: string
  keyHint: string
  icon: typeof Sparkles
}> = [
  { id: 'templates', label: 'Templates', keyHint: '1', icon: Sparkles },
  { id: 'languages', label: 'Languages & Work', keyHint: '2', icon: Code2 },
  { id: 'commits', label: 'Commits & KPIs', keyHint: '3', icon: Activity },
]

const RING = 104
const STROKE = 8
const R = (RING - STROKE) / 2
const CIRC = 2 * Math.PI * R

export function ProfileWorkspace({
  analysis,
  activeTab,
  onChangeTab,
  selectedTemplate,
  onSelectTemplate,
  roastOpen,
  onToggleRoast,
  isDeepScanning,
  onRunDeepScan,
  onCopyShareLink,
  exportTrigger,
}: ProfileWorkspaceProps) {
  const { profile, kpis, vastuScore, verdict, verdictTone } = analysis
  const tone = TONE_STYLES[verdictTone]
  const offset = CIRC * (1 - Math.max(0, Math.min(100, vastuScore)) / 100)
  const joinedYear = new Date(profile.createdAt).getFullYear()

  return (
    <div className="flex flex-col gap-5 py-7 sm:py-8">
      {/* Developer Hero Profile Card */}
      <SpotlightCard className="rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
            <div
              className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-[#141418] p-0.5 sm:h-24 sm:w-24"
              style={{ borderColor: tone.stroke }}
            >
              <img
                src={profile.avatarDataUrl}
                alt={`${profile.login} GitHub avatar`}
                className="h-full w-full rounded-[13px] object-cover"
              />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={profile.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 text-xl font-bold tracking-tight text-zinc-50 hover:text-white sm:text-2xl"
                >
                  <span className="truncate">{profile.name || profile.login}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-500 group-hover:text-zinc-200" />
                </a>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tone.badge}`}>
                  <ShieldCheck className="h-3 w-3" />
                  {verdict}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-zinc-400">
                <span>@{profile.login}</span>
                {profile.location && (
                  <span className="inline-flex items-center gap-1 text-zinc-500">
                    <MapPin className="h-3 w-3" />
                    {profile.location}
                  </span>
                )}
                {profile.company && (
                  <span className="inline-flex items-center gap-1 text-zinc-500">
                    <Building2 className="h-3 w-3" />
                    {profile.company}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-zinc-500">
                  <Calendar className="h-3 w-3" />
                  Joined {joinedYear}
                </span>
              </div>

              {profile.bio && (
                <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
                  {profile.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onCopyShareLink}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-white/20 hover:text-white"
                >
                  <Link2 className="h-3 w-3 text-emerald-400" />
                  Copy share link
                </button>

                {!analysis.deepScanCompleted ? (
                  <button
                    type="button"
                    disabled={isDeepScanning}
                    onClick={onRunDeepScan}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                    title="Fetches recent commit history from top 6 original repositories (~6 extra API calls)"
                  >
                    {isDeepScanning ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    <span>{isDeepScanning ? 'Scanning commits…' : 'Deep Commit Scan (+6 calls)'}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
                    Deep scan complete
                  </span>
                )}

                <span className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-2 py-1 font-mono text-[10px] text-zinc-500">
                  Public repos · {analysis.eventsWindowDays}d event window
                </span>
              </div>
            </div>
          </div>

          {/* Animated Vastu Ring */}
          <div className="flex shrink-0 items-center gap-4 lg:flex-col lg:gap-1">
            <div className="relative" style={{ width: RING, height: RING }}>
              <svg width={RING} height={RING} viewBox={`0 0 ${RING} ${RING}`} className="-rotate-90">
                <circle cx={RING / 2} cy={RING / 2} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={STROKE} />
                <motion.circle
                  cx={RING / 2}
                  cy={RING / 2}
                  r={R}
                  fill="none"
                  stroke={tone.stroke}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  strokeDasharray={CIRC}
                  initial={{ strokeDashoffset: CIRC }}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <NumberFlow value={vastuScore} className={`font-mono text-2xl font-bold ${tone.text}`} />
                <span className="font-mono text-[10px] text-zinc-500">/ 100</span>
              </div>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Dev Vastu
            </span>
          </div>
        </div>

        {/* Animated KPI Ribbon */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Total Stars', val: kpis.totalStars, icon: Star, color: 'text-amber-400', suffix: '' },
            { label: 'Original Repos', val: kpis.originalRepos, icon: FolderGit2, color: 'text-emerald-400', suffix: '' },
            { label: 'Recent Commits', val: kpis.recentCommits, icon: GitCommitHorizontal, color: 'text-blue-400', suffix: '' },
            { label: 'Languages', val: kpis.totalLanguages, icon: Code2, color: 'text-zinc-300', suffix: '' },
            { label: 'Peak Streak', val: kpis.longestStreak, icon: Flame, color: 'text-red-400', suffix: 'd' },
            { label: 'Followers', val: profile.followers, icon: Users, color: 'text-zinc-300', suffix: '' },
          ].map(({ label, val, icon: Icon, color, suffix }) => (
            <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
                <Icon className={`h-3 w-3 ${color}`} />
                <span className="truncate">{label}</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-100" title={val.toLocaleString()}>
                {val >= 10_000 ? (
                  <span>{formatShortNumber(val)}{suffix}</span>
                ) : (
                  <NumberFlow value={val} suffix={suffix} />
                )}
              </p>
            </div>
          ))}
        </div>
      </SpotlightCard>

      {/* Workspace Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Developer profile views"
          className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#101013] p-1"
        >
          {TABS.map(({ id, label, keyHint, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onChangeTab(id)}
                className={`relative inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  active ? 'text-[#09090B]' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="profile-tab-indicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-[#FAFAFA]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{label}</span>
                <kbd
                  className={`relative z-10 hidden rounded px-1 font-mono text-[10px] md:inline ${
                    active ? 'bg-black/10 text-zinc-700' : 'bg-white/[0.05] text-zinc-600'
                  }`}
                >
                  {keyHint}
                </kbd>
              </button>
            )
          })}
        </div>

        <span className="font-mono text-[11px] text-zinc-500">
          {analysis.fromCache ? 'Cached · 0 quota used' : `${analysis.apiCallsUsed} API calls`}
        </span>
      </div>

      {/* Active Tab View */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {activeTab === 'templates' && (
            <ProfileTemplateStudio
              analysis={analysis}
              selectedTemplate={selectedTemplate}
              onSelectTemplate={onSelectTemplate}
              onCopyShareLink={onCopyShareLink}
              exportTrigger={exportTrigger}
            />
          )}
          {activeTab === 'languages' && <LanguageWorkLab analysis={analysis} />}
          {activeTab === 'commits' && (
            <CommitPulsePanel
              analysis={analysis}
              roastOpen={roastOpen}
              onToggleRoast={onToggleRoast}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
