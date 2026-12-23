import { useMemo, useState } from 'react'
import { ResponsiveTreeMap } from '@nivo/treemap'
import { motion } from 'framer-motion'
import {
  Code2,
  ExternalLink,
  GitCommitHorizontal,
  GitFork,
  Search,
  Star,
  X,
} from 'lucide-react'
import type { DeveloperAnalysis } from '../types/repo'
import { formatBytesCompact } from '../lib/languageColors'
import { SpotlightCard } from './SpotlightCard'

interface LanguageWorkLabProps {
  analysis: DeveloperAnalysis
}

interface LangTreeNode {
  name: string
  value?: number
  color?: string
  language?: string
  description?: string | null
  stars?: number
  url?: string
  children?: LangTreeNode[]
}

const TREE_THEME = {
  background: '#09090B',
  text: {
    fontSize: 11,
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
    fill: '#E4E4E7',
  },
  labels: {
    text: {
      fontSize: 11,
      fontWeight: 600,
      fontFamily:
        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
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

export function LanguageWorkLab({ analysis }: LanguageWorkLabProps) {
  const [activeLanguage, setActiveLanguage] = useState<string | null>(
    analysis.languages[0]?.language ?? null,
  )
  const [filterText, setFilterText] = useState('')

  const selectedBucket = useMemo(() => {
    if (!activeLanguage) return analysis.languages[0] ?? null
    return (
      analysis.languages.find((l) => l.language === activeLanguage) ??
      analysis.languages[0] ??
      null
    )
  }, [analysis.languages, activeLanguage])

  const treeData = useMemo<LangTreeNode>(() => {
    const children: LangTreeNode[] = analysis.languages.slice(0, 10).map((lang) => ({
      name: lang.language,
      color: lang.color,
      children: lang.projects.slice(0, 6).map((p) => ({
        name: `${p.name}`,
        value: Math.max(1000, p.languagesBytes[lang.language] ?? p.sizeKb * 1024),
        color: lang.color,
        language: lang.language,
        description: p.description,
        stars: p.stargazersCount,
        url: p.htmlUrl,
      })),
    }))
    return { name: `@${analysis.profile.login}`, children }
  }, [analysis.languages, analysis.profile.login])

  const filteredProjects = useMemo(() => {
    if (!selectedBucket) return []
    const needle = filterText.trim().toLowerCase()
    if (!needle) return selectedBucket.projects
    return selectedBucket.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        (p.description?.toLowerCase().includes(needle) ?? false) ||
        p.topics.some((t) => t.toLowerCase().includes(needle)),
    )
  }, [selectedBucket, filterText])

  if (analysis.languages.length === 0) {
    return (
      <SpotlightCard className="rounded-2xl p-8 text-center">
        <p className="text-sm text-zinc-400">
          No language metadata was detected on @{analysis.profile.login}&apos;s public repositories yet.
        </p>
      </SpotlightCard>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Proportional Stacked Bar */}
      <SpotlightCard className="rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100 sm:text-base">
              Language Share &amp; Work Map
            </h2>
          </div>
          <span className="text-xs text-zinc-400">
            Click any language below to see every project &amp; commit built in it
          </span>
        </div>

        <div className="flex h-7 w-full overflow-hidden rounded-xl border border-white/10 bg-black/40 p-0.5">
          {analysis.languages.slice(0, 12).map((lang) => {
            const isSelected = selectedBucket?.language === lang.language
            return (
              <button
                key={lang.language}
                type="button"
                onClick={() => setActiveLanguage(lang.language)}
                style={{
                  width: `${Math.max(1.5, lang.sharePct)}%`,
                  backgroundColor: lang.color,
                  opacity: isSelected ? 1 : 0.65,
                }}
                title={`${lang.language}: ${lang.sharePct.toFixed(1)}% (${lang.repoCount} repos)`}
                className="flex h-full min-w-[6px] cursor-pointer items-center justify-center transition-opacity first:rounded-l-lg last:rounded-r-lg hover:opacity-100"
              >
                {lang.sharePct >= 12 && (
                  <span className="truncate px-1 font-mono text-[10px] font-bold text-zinc-950">
                    {Math.round(lang.sharePct)}%
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Interactive Language Pill Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {analysis.languages.slice(0, 10).map((lang) => {
            const active = selectedBucket?.language === lang.language
            return (
              <motion.button
                key={lang.language}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveLanguage(lang.language)}
                className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-white/35 bg-white/[0.1]'
                    : 'border-white/[0.07] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-zinc-100">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="truncate">{lang.language}</span>
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {lang.sharePct.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
                  <span>{lang.repoCount} {lang.repoCount === 1 ? 'repo' : 'repos'}</span>
                  <span>{formatBytesCompact(lang.bytes)}</span>
                </div>
              </motion.button>
            )
          })}
        </div>
      </SpotlightCard>

      {/* Two-Column Interactive Treemap + Selected Language Work Ledger */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <SpotlightCard className="rounded-2xl p-4 sm:p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-100">
              Language → Project Treemap
            </h3>
            <span className="font-mono text-[10px] text-zinc-500">
              Click tile to focus language
            </span>
          </div>
          <div className="h-[390px] w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
            <ResponsiveTreeMap<LangTreeNode>
              data={treeData}
              identity="name"
              value="value"
              margin={{ top: 4, right: 4, bottom: 4, left: 4 }}
              colors={(node) => {
                if (!node.isLeaf) return '#18181B'
                const lang = node.data.language
                const base = node.data.color ?? '#52525B'
                if (selectedBucket && lang && lang !== selectedBucket.language) {
                  return `${base}36`
                }
                return base
              }}
              innerPadding={2}
              outerPadding={4}
              borderWidth={1}
              borderColor="#09090B"
              parentLabelPosition="top"
              parentLabelPadding={4}
              parentLabelSize={15}
              parentLabelTextColor="#E4E4E7"
              label={(node) => node.data.name}
              labelSkipSize={48}
              labelTextColor="#09090B"
              animate={false}
              theme={TREE_THEME}
              onClick={(node) => {
                if (node.data.language) {
                  setActiveLanguage(node.data.language)
                } else if (!node.isLeaf && node.data.name) {
                  setActiveLanguage(node.data.name)
                }
              }}
              tooltip={({ node }) => (
                <div className="max-w-xs rounded-xl border border-white/15 bg-[#09090B]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
                  <p className="font-mono font-semibold text-zinc-100">
                    {node.data.name}
                  </p>
                  {node.data.language && (
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                      {node.data.language} · {node.data.stars ?? 0}★
                    </p>
                  )}
                  {node.data.description && (
                    <p className="mt-1 text-[11px] text-zinc-300">
                      {node.data.description}
                    </p>
                  )}
                </div>
              )}
            />
          </div>
        </SpotlightCard>

        {/* Detailed Work Built in Active Language */}
        {selectedBucket && (
          <SpotlightCard className="flex flex-col rounded-2xl p-4 sm:p-5 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: selectedBucket.color }}
                />
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">
                    Work Built in {selectedBucket.language}
                  </h3>
                  <p className="font-mono text-[10px] text-zinc-500">
                    {selectedBucket.repoCount} repos · {selectedBucket.totalStars}★ · {selectedBucket.commitCount} recent commits
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-44">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3 w-3 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter work…"
                  className="w-full rounded-lg border border-white/10 bg-black/35 py-1.5 pr-7 pl-7 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/40 focus:outline-none"
                />
                {filterText && (
                  <button
                    type="button"
                    onClick={() => setFilterText('')}
                    aria-label="Clear filter"
                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-zinc-200"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="dark-scroll mt-3.5 max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.fullName}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 transition hover:border-white/15"
                >
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={proj.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold text-zinc-100 hover:text-emerald-300"
                    >
                      <span className="truncate">{proj.name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-zinc-500 group-hover:text-emerald-300" />
                    </a>

                    <div className="flex shrink-0 items-center gap-2.5 font-mono text-[10px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 text-amber-400" />
                        {proj.stargazersCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitFork className="h-3 w-3 text-zinc-500" />
                        {proj.forksCount}
                      </span>
                    </div>
                  </div>

                  {proj.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      {proj.description}
                    </p>
                  )}

                  {proj.topics.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {proj.topics.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] text-zinc-400"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {proj.recentCommitMessages.length > 0 && (
                    <div className="mt-2.5 border-t border-white/[0.06] pt-2">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
                        <GitCommitHorizontal className="h-3 w-3 text-emerald-400" />
                        <span className="truncate text-zinc-300">
                          {proj.recentCommitMessages[0]}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {filteredProjects.length === 0 && (
                <p className="py-10 text-center text-xs text-zinc-500">
                  No projects match &ldquo;{filterText}&rdquo; in {selectedBucket.language}.
                </p>
              )}
            </div>
          </SpotlightCard>
        )}
      </div>
    </div>
  )
}
