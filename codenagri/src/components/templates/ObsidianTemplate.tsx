import type { DeveloperAnalysis, TemplateDensity } from '../../types/repo'
import { TONE_HEX, formatShortNumber, getSparkBars } from './templateUtils'

interface TemplateProps {
  analysis: DeveloperAnalysis
  density: TemplateDensity
}

export function ObsidianTemplate({ analysis, density }: TemplateProps) {
  const { profile, kpis, languages, commits, vastuScore, verdict, verdictTone } = analysis
  const tone = TONE_HEX[verdictTone]
  const topLangs = languages.slice(0, density === 'detailed' ? 6 : 5)
  const workLangs = languages.slice(0, density === 'detailed' ? 4 : 3)
  const sparkBars = getSparkBars(analysis, 28)
  const joinedYear = new Date(profile.createdAt).getFullYear()
  const topInsight = analysis.insights[0]

  return (
    <div
      className="w-full overflow-hidden rounded-lg border p-6 sm:p-8"
      style={{
        backgroundColor: '#0C0C0E',
        borderColor: 'rgba(255,255,255,0.12)',
        color: '#FAFAFA',
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
      }}
    >
      {/* Masthead */}
      <div
        className="flex items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'rgba(255,255,255,0.09)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="grid h-5 w-5 grid-cols-2 grid-rows-2 gap-[2px] rounded-[3px] border p-[2px]"
            style={{ backgroundColor: '#141418', borderColor: 'rgba(255,255,255,0.14)' }}
          >
            <span className="rounded-[0.5px]" style={{ backgroundColor: '#10B981' }} />
            <span className="rounded-[0.5px]" style={{ backgroundColor: '#F59E0B' }} />
            <span className="rounded-[0.5px]" style={{ backgroundColor: '#52525B' }} />
            <span className="rounded-[0.5px]" style={{ backgroundColor: '#EF4444' }} />
          </div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: '#FAFAFA' }}>
            CodeNagri
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: '#71717A' }}>
            / Developer Dossier
          </span>
        </div>

        <span className="font-mono text-[10px]" style={{ color: '#71717A' }}>
          est. {joinedYear} · public
        </span>
      </div>

      {/* Hero Split: Avatar + Identity vs. Big Tabular Score */}
      <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex min-w-0 items-center gap-4">
          <img
            src={profile.avatarDataUrl}
            alt={`${profile.login} avatar`}
            className="h-16 w-16 shrink-0 rounded-md border object-cover"
            style={{ borderColor: 'rgba(255,255,255,0.14)' }}
          />
          <div className="min-w-0">
            <h3 className="truncate text-2xl font-semibold tracking-tight" style={{ color: '#FAFAFA', letterSpacing: '-0.03em' }}>
              {profile.name || profile.login}
            </h3>
            <p className="font-mono text-xs" style={{ color: '#A1A1AA' }}>
              @{profile.login}
              {profile.location ? ` · ${profile.location}` : ''}
            </p>
            {profile.bio && (
              <p className="mt-1 max-w-md truncate text-xs" style={{ color: '#71717A' }}>
                {profile.bio}
              </p>
            )}
            <div className="mt-2 inline-flex items-center gap-2 text-xs font-medium">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tone.accent }} />
              <span style={{ color: tone.accent }}>{verdict}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0 sm:text-right">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
            Dev Vastu
          </p>
          <div className="mt-0.5 flex items-baseline gap-1 sm:justify-end">
            <span
              className="font-mono text-5xl font-semibold leading-none sm:text-6xl"
              style={{ color: tone.accent, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' }}
            >
              {vastuScore}
            </span>
            <span className="font-mono text-sm" style={{ color: '#71717A' }}>/100</span>
          </div>
          <div className="mt-2 h-[2px] w-full overflow-hidden sm:ml-auto sm:w-28" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
            <div className="h-full" style={{ width: `${Math.max(2, Math.min(100, vastuScore))}%`, backgroundColor: tone.accent }} />
          </div>
        </div>
      </div>

      {/* Hairline-Divided KPI Ledger (Zero Box Soup) */}
      <div
        className="mt-7 grid grid-cols-2 border-y sm:grid-cols-5"
        style={{ borderColor: 'rgba(255,255,255,0.09)' }}
      >
        {[
          { label: 'Stars', value: formatShortNumber(kpis.totalStars) },
          { label: 'Repos', value: String(kpis.originalRepos) },
          { label: 'Commits', value: String(kpis.recentCommits) },
          { label: 'Languages', value: String(kpis.totalLanguages) },
          { label: 'Streak', value: `${kpis.longestStreak}d` },
        ].map((item, idx) => (
          <div
            key={item.label}
            className="py-3.5"
            style={{
              paddingLeft: idx > 0 ? 14 : 0,
              borderLeft: idx > 0 ? '1px solid rgba(255,255,255,0.09)' : undefined,
            }}
          >
            <p className="font-mono text-[9.5px] uppercase tracking-[0.12em]" style={{ color: '#71717A' }}>
              {item.label}
            </p>
            <p className="mt-1 font-mono text-xl font-semibold" style={{ color: '#FAFAFA', fontVariantNumeric: 'tabular-nums' }}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Proportional Language Share Bar */}
      <div className="mt-6">
        <div className="flex h-2 w-full gap-[2px] overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}>
          {topLangs.map((lang) => (
            <div key={lang.language} style={{ width: `${Math.max(2, lang.sharePct)}%`, backgroundColor: lang.color }} />
          ))}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px]">
          {topLangs.map((lang) => (
            <span key={lang.language} className="inline-flex items-center gap-1.5" style={{ color: '#D4D4D8' }}>
              <span className="h-2 w-2 rounded-[1px]" style={{ backgroundColor: lang.color }} />
              <span>{lang.language}</span>
              <span style={{ color: '#71717A' }}>{lang.sharePct.toFixed(0)}%</span>
            </span>
          ))}
        </div>
      </div>

      {/* Hairline Work-by-Language Table */}
      {workLangs.length > 0 && (
        <div className="mt-6 border-t pt-4" style={{ borderColor: 'rgba(255,255,255,0.09)' }}>
          <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
            Shipped Work by Language
          </p>
          <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
            {workLangs.map((bucket) => (
              <div key={bucket.language} className="grid grid-cols-12 items-center gap-3 py-2 text-xs" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
                <span className="col-span-4 flex items-center gap-2 font-medium sm:col-span-3" style={{ color: '#F4F4F5' }}>
                  <span className="h-2 w-2 shrink-0 rounded-[1px]" style={{ backgroundColor: bucket.color }} />
                  <span className="truncate">{bucket.language}</span>
                </span>
                <span className="col-span-5 truncate font-mono text-[11px] sm:col-span-6" style={{ color: '#A1A1AA' }}>
                  {bucket.projects.slice(0, 2).map((p) => p.name).join(' · ')}
                </span>
                <span className="col-span-3 text-right font-mono text-[10px]" style={{ color: '#71717A' }}>
                  {bucket.repoCount}r · {bucket.totalStars}★
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Activity + Recent Commits */}
      {density === 'detailed' && (
        <div className="mt-5 grid grid-cols-1 gap-5 border-t pt-4 sm:grid-cols-12" style={{ borderColor: 'rgba(255,255,255,0.09)' }}>
          <div className="sm:col-span-7">
            <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
              Recent Commits
            </p>
            <div className="space-y-1.5 font-mono text-[10.5px]">
              {commits.slice(0, 3).map((c) => (
                <p key={c.sha} className="truncate" style={{ color: '#D4D4D8' }}>
                  <span style={{ color: '#71717A' }}>{c.sha}</span> {c.message}
                </p>
              ))}
              {commits.length === 0 && (
                <p style={{ color: '#71717A' }}>Run Deep Commit Scan for commit messages.</p>
              )}
            </div>
          </div>
          <div className="sm:col-span-5">
            <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
              30d Pulse
            </p>
            <div className="flex h-10 items-end gap-[2px]">
              {sparkBars.map((h, i) => (
                <div
                  key={i}
                  className="flex-1"
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    backgroundColor: h > 0.15 ? tone.accent : 'rgba(255,255,255,0.08)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {topInsight && (
        <div className="mt-5 border-l-2 py-0.5 pl-3.5" style={{ borderColor: tone.accent }}>
          <p className="text-xs leading-relaxed" style={{ color: '#A1A1AA' }}>{topInsight}</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 font-mono text-[10px] uppercase tracking-[0.08em]" style={{ borderColor: 'rgba(255,255,255,0.09)', color: '#71717A' }}>
        <span>{kpis.documentedReposPct}% described · {kpis.activeDays} active days · {analysis.eventsWindowDays}d window</span>
        <span style={{ color: '#A1A1AA' }}>codenagri / {new Date(analysis.scannedAt).getFullYear()}</span>
      </div>
    </div>
  )
}
