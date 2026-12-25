import { ResponsiveBar } from '@nivo/bar'
import { motion } from 'framer-motion'
import { BarChart3, ExternalLink, GitCommitHorizontal, ShieldCheck } from 'lucide-react'
import type { DeveloperAnalysis } from '../types/repo'
import { SpotlightCard } from './SpotlightCard'

interface CommitPulsePanelProps {
  analysis: DeveloperAnalysis
}

const BAR_THEME = {
  background: 'transparent',
  text: {
    fontSize: 10,
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
    fill: '#A1A1AA',
  },
  axis: {
    ticks: {
      text: {
        fill: '#71717A',
        fontSize: 10,
      },
    },
  },
  grid: {
    line: {
      stroke: 'rgba(255,255,255,0.06)',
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

export function CommitPulsePanel({ analysis }: CommitPulsePanelProps) {
  const barData = analysis.dailyActivity.map((d) => ({
    date: d.date,
    label: d.label.split(' ')[1] || d.label,
    commits: d.commits,
    events: d.events,
  }))

  return (
    <div className="flex flex-col gap-5">
      {/* 2-Column Activity Chart + Vastu Score Pillar Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <SpotlightCard className="rounded-xl p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-sm font-bold tracking-tight text-zinc-100 sm:text-base">
                30-Day Public Commit Pulse
              </h2>
            </div>
            <span className="font-mono text-[10px] text-zinc-500">
              {analysis.kpis.recentCommits} commits · {analysis.kpis.activeDays} active days
            </span>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveBar
              data={barData}
              keys={['commits']}
              indexBy="date"
              margin={{ top: 10, right: 12, bottom: 32, left: 38 }}
              padding={0.28}
              colors={['#10B981']}
              borderRadius={4}
              enableLabel={false}
              axisBottom={{
                tickSize: 0,
                tickPadding: 8,
                format: (v) => {
                  const idx = barData.findIndex((b) => b.date === v)
                  return idx % 5 === 0 ? String(v).slice(5) : ''
                },
              }}
              axisLeft={{
                tickSize: 0,
                tickPadding: 8,
              }}
              animate={true}
              motionConfig="gentle"
              theme={BAR_THEME}
              tooltip={({ data }) => (
                <div className="rounded-lg border border-white/15 bg-[#101013] px-3 py-2 text-xs">
                  <p className="font-mono font-semibold text-zinc-100">{data.date}</p>
                  <p className="mt-0.5 font-mono text-emerald-300">
                    {data.commits} commit{data.commits === 1 ? '' : 's'}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-400">
                    {data.events} public event{data.events === 1 ? '' : 's'}
                  </p>
                </div>
              )}
            />
          </div>
        </SpotlightCard>

        <SpotlightCard className="flex flex-col justify-between rounded-xl p-4 sm:p-5 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">
                  Developer Vastu Pillars
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-zinc-100">
                {analysis.vastuScore}/100
              </span>
            </div>

            <div className="space-y-3.5">
              {analysis.breakdown.map((item) => {
                const pct = Math.round((item.points / item.maxPoints) * 100)
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{item.label}</span>
                      <span className="font-mono text-[11px] text-zinc-300">
                        {item.points}
                        <span className="text-zinc-500">/{item.maxPoints}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor:
                            pct >= 75 ? '#10B981' : pct >= 45 ? '#F59E0B' : '#EF4444',
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-zinc-500">{item.detail}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* Recent Commit Feed */}
      <SpotlightCard className="rounded-xl p-4 sm:p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">
              Recent Commit Highlights
            </h3>
          </div>
          <span className="font-mono text-[10px] text-zinc-500">
            {analysis.deepScanCompleted ? 'Deep-scanned' : 'From public events'}
          </span>
        </div>

        {analysis.commits.length > 0 ? (
          <div className="dark-scroll max-h-[340px] divide-y divide-white/[0.06] overflow-y-auto">
            {analysis.commits.slice(0, 20).map((c) => (
              <a
                key={`${c.repoFullName}-${c.sha}`}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 py-2.5 text-xs transition hover:bg-white/[0.03]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: c.languageColor }}
                    title={c.primaryLanguage}
                  />
                  <span className="shrink-0 font-mono text-[10px] text-amber-300/90">
                    {c.sha}
                  </span>
                  <span className="hidden shrink-0 rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
                    {c.repoFullName.split('/')[1] || c.repoFullName}
                  </span>
                  <span className="truncate text-zinc-200 group-hover:text-white">
                    {c.message}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-zinc-500">
                  <span>{c.date.slice(0, 10)}</span>
                  <ExternalLink className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                </div>
              </a>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-xs text-zinc-500">
            No public PushEvent commit messages found in the recent window. Click <strong>Deep Commit Scan</strong> above to pull commits directly from top repositories.
          </p>
        )}
      </SpotlightCard>
    </div>
  )
}
