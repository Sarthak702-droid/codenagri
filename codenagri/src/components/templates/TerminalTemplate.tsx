import type { DeveloperAnalysis, TemplateDensity } from '../../types/repo'
import { TONE_HEX, formatShortNumber } from './templateUtils'

interface TemplateProps {
  analysis: DeveloperAnalysis
  density: TemplateDensity
}

function makeAsciiBar(pct: number, width = 14): string {
  const filled = Math.max(1, Math.min(width, Math.round((pct / 100) * width)))
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

export function TerminalTemplate({ analysis, density }: TemplateProps) {
  const { profile, kpis, languages, commits, vastuScore, verdict, verdictTone } = analysis
  const tone = TONE_HEX[verdictTone]
  const topLangs = languages.slice(0, density === 'detailed' ? 6 : 4)

  return (
    <div
      className="w-full overflow-hidden rounded-lg border p-6 sm:p-8"
      style={{
        backgroundColor: '#09090B',
        borderColor: 'rgba(255,255,255,0.16)',
        color: '#E4E4E7',
        fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
      }}
    >
      {/* Pure Monospace Header */}
      <div className="flex items-center justify-between border-b pb-3.5 text-[10.5px]" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
        <div className="flex items-center gap-2">
          <span style={{ color: '#10B981' }}>$</span>
          <span style={{ color: '#71717A' }}>codenagri audit</span>
          <span style={{ color: '#FAFAFA' }}>@{profile.login}</span>
        </div>
        <span style={{ color: tone.accent }}>[{vastuScore}/100] {verdict.toUpperCase()}</span>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <img
          src={profile.avatarDataUrl}
          alt={`${profile.login} avatar`}
          className="h-14 w-14 shrink-0 rounded-[4px] border object-cover"
          style={{ borderColor: 'rgba(255,255,255,0.18)' }}
        />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold" style={{ color: '#FAFAFA' }}>
            {profile.name || profile.login}
          </p>
          <p className="text-[11px]" style={{ color: '#A1A1AA' }}>
            {profile.htmlUrl.replace(/^https?:\/\//, '')}
          </p>
          <p className="mt-1 text-[10px]" style={{ color: '#71717A' }}>
            followers={formatShortNumber(profile.followers)}  stars={formatShortNumber(kpis.totalStars)}  repos={kpis.originalRepos}  commits={kpis.recentCommits}  streak={kpis.longestStreak}d
          </p>
        </div>
      </div>

      {/* Pure Hairline Language Table (zero inner boxes) */}
      <div className="mt-6 border-t pt-4" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
        <p className="mb-3 text-[10px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
          // LANGUAGES &amp; SHIPPED WORK
        </p>
        <div className="space-y-2 text-[11px]">
          {topLangs.map((lang) => (
            <div key={lang.language} className="grid grid-cols-12 items-center gap-2">
              <span className="col-span-3 truncate" style={{ color: '#FAFAFA' }}>
                {lang.language}
              </span>
              <span className="col-span-4 text-[10px] tracking-tight" style={{ color: lang.color }}>
                {makeAsciiBar(lang.sharePct, 12)}
              </span>
              <span className="col-span-2 text-right text-[10px]" style={{ color: '#A1A1AA' }}>
                {lang.sharePct.toFixed(0)}%
              </span>
              <span className="col-span-3 truncate text-right text-[10px]" style={{ color: '#71717A' }}>
                {lang.projects[0]?.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {density === 'detailed' && (
        <div className="mt-5 border-t pt-4" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <p className="mb-2.5 text-[10px] uppercase tracking-[0.14em]" style={{ color: '#71717A' }}>
            // RECENT COMMIT LOG
          </p>
          <div className="space-y-1.5 text-[10.5px]">
            {commits.slice(0, 4).map((c) => (
              <p key={c.sha} className="truncate">
                <span style={{ color: '#A1A1AA' }}>{c.sha}</span>{' '}
                <span style={{ color: '#52525B' }}>[{c.repoFullName.split('/')[1] || c.repoFullName}]</span>{' '}
                <span style={{ color: '#E4E4E7' }}>{c.message}</span>
              </p>
            ))}
            {commits.length === 0 && (
              <p style={{ color: '#71717A' }}>no recent public commit payloads — run deep scan</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 flex items-center justify-between border-t pt-3.5 text-[10px]" style={{ borderColor: 'rgba(255,255,255,0.1)', color: '#63636B' }}>
        <span>
          exit 0 · {analysis.apiCallsUsed} calls · {kpis.documentedReposPct}% described
        </span>
        <span style={{ color: '#A1A1AA' }}>codenagri / mono</span>
      </div>
    </div>
  )
}
