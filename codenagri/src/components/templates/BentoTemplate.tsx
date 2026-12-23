import type { DeveloperAnalysis, TemplateDensity } from '../../types/repo'
import { TONE_HEX, formatShortNumber, getSparkBars } from './templateUtils'

interface TemplateProps {
  analysis: DeveloperAnalysis
  density: TemplateDensity
}

export function BentoTemplate({ analysis, density }: TemplateProps) {
  const { profile, kpis, languages, breakdown, vastuScore, verdict, verdictTone } = analysis
  const tone = TONE_HEX[verdictTone]
  const topLangs = languages.slice(0, density === 'detailed' ? 6 : 4)
  const sparkBars = getSparkBars(analysis, 24)

  return (
    <div
      className="w-full overflow-hidden rounded-lg border p-3 sm:p-4"
      style={{
        backgroundColor: '#09090B',
        borderColor: 'rgba(255,255,255,0.12)',
        color: '#FAFAFA',
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
      }}
    >
      {/* Flat Linear-style Bento Grid (zero radial gradient smears) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <div
          className="flex flex-col justify-between rounded-md p-5 sm:col-span-8"
          style={{ backgroundColor: '#111114' }}
        >
          <div className="flex items-center gap-4">
            <img
              src={profile.avatarDataUrl}
              alt={`${profile.login} avatar`}
              className="h-14 w-14 shrink-0 rounded-md object-cover"
            />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: '#71717A' }}>
                @{profile.login}
              </p>
              <h3 className="truncate text-xl font-semibold tracking-tight sm:text-2xl" style={{ color: '#FAFAFA', letterSpacing: '-0.025em' }}>
                {profile.name || profile.login}
              </h3>
              {profile.bio && (
                <p className="mt-0.5 truncate text-xs" style={{ color: '#A1A1AA' }}>
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t pt-3 font-mono text-[10px]" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#A1A1AA' }}>
            <span>{formatShortNumber(profile.followers)} followers</span>
            <span>{kpis.originalRepos} original repos</span>
            <span>top: {kpis.topLanguage}</span>
          </div>
        </div>

        <div
          className="flex flex-col justify-between rounded-md p-5 sm:col-span-4"
          style={{ backgroundColor: '#111114' }}
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
            Vastu Score
          </span>
          <div className="my-2 flex items-baseline gap-1">
            <span className="font-mono text-5xl font-semibold leading-none" style={{ color: tone.accent, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' }}>
              {vastuScore}
            </span>
            <span className="font-mono text-xs" style={{ color: '#71717A' }}>/100</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: tone.accent }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tone.accent }} />
            <span>{verdict}</span>
          </div>
        </div>

        {[
          { label: 'Stars', value: formatShortNumber(kpis.totalStars) },
          { label: 'Commits', value: String(kpis.recentCommits) },
          { label: 'Peak Streak', value: `${kpis.longestStreak}d` },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-md px-4 py-3.5 sm:col-span-4"
            style={{ backgroundColor: '#111114' }}
          >
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
              {item.label}
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold leading-none" style={{ color: '#FAFAFA', fontVariantNumeric: 'tabular-nums' }}>
              {item.value}
            </p>
          </div>
        ))}

        <div className="rounded-md p-5 sm:col-span-7" style={{ backgroundColor: '#111114' }}>
          <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em]">
            <span style={{ color: '#71717A' }}>Languages &amp; Work</span>
            <span style={{ color: '#A1A1AA' }}>{kpis.totalLanguages} total</span>
          </div>

          <div className="space-y-2.5">
            {topLangs.map((lang) => (
              <div key={lang.language}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex min-w-0 items-center gap-2 font-medium" style={{ color: '#F4F4F5' }}>
                    <span className="h-2 w-2 shrink-0 rounded-[1px]" style={{ backgroundColor: lang.color }} />
                    <span>{lang.language}</span>
                    <span className="truncate font-mono text-[10px]" style={{ color: '#71717A' }}>
                      {lang.projects[0]?.name}
                    </span>
                  </span>
                  <span className="font-mono text-[10px]" style={{ color: '#A1A1AA' }}>
                    {lang.sharePct.toFixed(0)}%
                  </span>
                </div>
                <div className="mt-1 h-[3px] w-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
                  <div className="h-full" style={{ width: `${Math.max(3, lang.sharePct)}%`, backgroundColor: lang.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-md p-5 sm:col-span-5" style={{ backgroundColor: '#111114' }}>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: '#71717A' }}>
              Activity Pulse
            </p>
            <div className="mt-4 flex h-16 items-end gap-[2px]">
              {sparkBars.map((h, i) => (
                <div
                  key={i}
                  className="flex-1"
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    backgroundColor: h > 0.15 ? '#FAFAFA' : 'rgba(255,255,255,0.08)',
                    opacity: h > 0.15 ? 0.85 : 1,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t pt-3 font-mono text-[10px]" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#71717A' }}>
            <span>{kpis.activeDays} active days</span>
            <span>{kpis.documentedReposPct}% docs</span>
          </div>
        </div>

        {density === 'detailed' && (
          <div className="grid grid-cols-2 gap-4 rounded-md p-4 sm:col-span-12 sm:grid-cols-5" style={{ backgroundColor: '#111114' }}>
            {breakdown.map((p) => (
              <div key={p.label}>
                <p className="truncate font-mono text-[9.5px] uppercase tracking-wider" style={{ color: '#71717A' }}>
                  {p.label}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold" style={{ color: '#FAFAFA', fontVariantNumeric: 'tabular-nums' }}>
                  {p.points}
                  <span className="text-[10px] font-normal" style={{ color: '#52525B' }}>/{p.maxPoints}</span>
                </p>
                <div className="mt-1.5 h-[2px] overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <div className="h-full" style={{ width: `${Math.round((p.points / p.maxPoints) * 100)}%`, backgroundColor: tone.accent }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between px-1 font-mono text-[9.5px] uppercase tracking-[0.1em]" style={{ color: '#52525B' }}>
        <span>public github snapshot · {analysis.eventsWindowDays}d events</span>
        <span style={{ color: '#A1A1AA' }}>codenagri / bento</span>
      </div>
    </div>
  )
}
