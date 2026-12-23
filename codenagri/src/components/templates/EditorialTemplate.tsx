import type { DeveloperAnalysis, TemplateDensity } from '../../types/repo'
import { TONE_HEX, formatShortNumber, getSparkBars } from './templateUtils'

interface TemplateProps {
  analysis: DeveloperAnalysis
  density: TemplateDensity
}

export function EditorialTemplate({ analysis, density }: TemplateProps) {
  const { profile, kpis, languages, commits, vastuScore, verdict, verdictTone } = analysis
  const tone = TONE_HEX[verdictTone]
  const topLangs = languages.slice(0, density === 'detailed' ? 6 : 4)
  const sparkBars = getSparkBars(analysis, 24)
  const joinedYear = new Date(profile.createdAt).getFullYear()

  return (
    <div
      className="w-full overflow-hidden rounded-2xl border p-7 sm:p-9"
      style={{
        backgroundColor: '#FAF9F6',
        borderColor: '#D6D3CD',
        color: '#111110',
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
      }}
    >
      {/* Clean Swiss Masthead */}
      <div
        className="flex items-center justify-between border-b pb-4"
        style={{ borderColor: '#E4E4E7' }}
      >
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: '#71717A' }}>
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: tone.accent }} />
          <span>CodeNagri Dossier</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
          Est. {joinedYear} · Public Profile
        </span>
      </div>

      {/* Editorial Hero */}
      <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex min-w-0 items-center gap-4">
          <img
            src={profile.avatarDataUrl}
            alt={`${profile.login} avatar`}
            className="h-16 w-16 shrink-0 rounded-md border object-cover"
            style={{ borderColor: '#D6D3CD' }}
          />
          <div className="min-w-0">
            <h3 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color: '#09090B' }}>
              {profile.name || profile.login}
            </h3>
            <p className="font-mono text-xs" style={{ color: '#52525B' }}>
              github.com/{profile.login}
            </p>
            {profile.bio && (
              <p className="mt-1.5 max-w-md text-xs leading-relaxed" style={{ color: '#52525B' }}>
                {profile.bio.length > 102 ? `${profile.bio.slice(0, 100)}…` : profile.bio}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 sm:text-right">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: '#71717A' }}>
            Vastu Index
          </p>
          <p className="mt-1 font-mono text-5xl font-bold leading-none tracking-tight" style={{ color: '#09090B' }}>
            {vastuScore}
            <span className="text-base font-normal" style={{ color: '#A1A1AA' }}>/100</span>
          </p>
          <p className="mt-1 text-xs font-semibold" style={{ color: tone.lightText }}>
            {verdict}
          </p>
        </div>
      </div>

      {/* Hairline KPI Ledger */}
      <div
        className="mt-7 grid grid-cols-2 border-y sm:grid-cols-5"
        style={{ borderColor: '#E4E4E7' }}
      >
        {[
          { label: 'Stars', value: formatShortNumber(kpis.totalStars) },
          { label: 'Originals', value: String(kpis.originalRepos) },
          { label: 'Commits', value: String(kpis.recentCommits) },
          { label: 'Languages', value: String(kpis.totalLanguages) },
          { label: 'Streak', value: `${kpis.longestStreak}d` },
        ].map((item, idx) => (
          <div
            key={item.label}
            className="py-4 sm:px-4"
            style={{
              borderLeft: idx > 0 ? '1px solid #E4E4E7' : undefined,
            }}
          >
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
              {item.label}
            </p>
            <p className="mt-1 font-mono text-xl font-bold" style={{ color: '#09090B' }}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Language & Work Matrix */}
      <div className="mt-6">
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: '#71717A' }}>
          Language Portfolio &amp; Selected Work
        </p>

        <div className="divide-y" style={{ borderColor: '#E4E4E7' }}>
          {topLangs.map((bucket) => (
            <div
              key={bucket.language}
              className="grid grid-cols-12 items-center gap-3 py-2.5 text-xs"
              style={{ borderColor: '#E4E4E7' }}
            >
              <div className="col-span-4 flex items-center gap-2 font-semibold sm:col-span-3" style={{ color: '#18181B' }}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: bucket.color }} />
                <span className="truncate">{bucket.language}</span>
              </div>

              <div className="col-span-5 truncate sm:col-span-5" style={{ color: '#52525B' }}>
                {bucket.projects.slice(0, 2).map((p) => p.name).join(' · ')}
              </div>

              <div className="hidden sm:col-span-2 sm:block">
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: '#E4E4E7' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(4, bucket.sharePct)}%`, backgroundColor: bucket.color }}
                  />
                </div>
              </div>

              <div className="col-span-3 text-right font-mono text-[11px] sm:col-span-2" style={{ color: '#18181B' }}>
                {bucket.sharePct.toFixed(0)}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {density === 'detailed' && (
        <div className="mt-6 grid grid-cols-1 gap-5 border-t pt-5 sm:grid-cols-12" style={{ borderColor: '#E4E4E7' }}>
          <div className="sm:col-span-7">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: '#71717A' }}>
              Recent Commit Notes
            </p>
            <div className="space-y-1.5">
              {commits.slice(0, 3).map((c) => (
                <p key={c.sha} className="truncate font-mono text-[10.5px]" style={{ color: '#3F3F46' }}>
                  <span style={{ color: '#A1A1AA' }}>{c.sha}</span> · {c.message}
                </p>
              ))}
              {commits.length === 0 && (
                <p className="text-[11px]" style={{ color: '#71717A' }}>
                  Enable Deep Commit Scan to populate commit notes.
                </p>
              )}
            </div>
          </div>
          <div className="sm:col-span-5">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: '#71717A' }}>
              Activity Rhythm (30d)
            </p>
            <div className="flex h-10 items-end gap-[3px]">
              {sparkBars.map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-[1px]"
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    backgroundColor: h > 0.15 ? '#18181B' : '#E4E4E7',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-6 flex items-center justify-between border-t pt-4 font-mono text-[10px]" style={{ borderColor: '#E4E4E7', color: '#71717A' }}>
        <span>{kpis.impactRatio} stars/repo · {kpis.documentedReposPct}% described</span>
        <span style={{ color: '#18181B' }}>CodeNagri Editorial</span>
      </div>
    </div>
  )
}
