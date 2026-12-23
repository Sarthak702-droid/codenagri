import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  List,
  Pin,
  RotateCcw,
} from 'lucide-react'
import type { RoastItem, RoastSpice, VerdictTone } from '../types/repo'
import { buildInitialsSvgDataUrl, resolveBestAvatarSrc } from '../lib/avatar'

interface RoastStageProps {
  items: RoastItem[]
  targetLabel: string
  ownerLogin: string
  avatarDataUrl?: string
  avatarUrl?: string
  verdictTone: VerdictTone
  score: number
  onInspectFilePath?: (path: string) => void
  onPinRoast?: (text: string) => void
}

const SPICE_OPTIONS: ReadonlyArray<{ id: RoastSpice; label: string }> = [
  { id: 'mild', label: 'Mild' },
  { id: 'medium', label: 'Medium' },
  { id: 'brutal', label: 'Brutal' },
]

const REACTIONS: ReadonlyArray<{ id: string; emoji: string; label: string }> = [
  { id: 'real', emoji: '💀', label: 'Too real' },
  { id: 'chai', emoji: '☕', label: 'Chai break' },
  { id: 'defend', emoji: '😤', label: 'Defend PR' },
  { id: 'fair', emoji: '🔥', label: 'Fair point' },
]

const TONE_ACCENT: Record<VerdictTone, string> = {
  emerald: '#10B981',
  gold: '#F59E0B',
  crimson: '#EF4444',
}

function getStampLabel(score: number): string {
  if (score >= 80) return 'SURVIVED'
  if (score >= 50) return 'NEEDS REFACTOR'
  return 'ROASTED'
}

export function RoastStage({
  items,
  targetLabel,
  ownerLogin,
  avatarDataUrl,
  avatarUrl,
  verdictTone,
  score,
  onInspectFilePath,
  onPinRoast,
}: RoastStageProps) {
  const [spice, setSpice] = useState<RoastSpice>('brutal')
  const [index, setIndex] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [replayNonce, setReplayNonce] = useState(0)
  const [typedCount, setTypedCount] = useState(0)
  const [reactions, setReactions] = useState<Record<string, Record<string, number>>>({})
  const [pinnedId, setPinnedId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [avatarFailed, setAvatarFailed] = useState(false)

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const safeIndex = Math.min(index, Math.max(0, items.length - 1))
  const current = items[safeIndex]
  const currentLine = current ? current.lines[spice] : ''
  const accent = TONE_ACCENT[verdictTone]
  const stampLabel = getStampLabel(score)

  const initialAvatarSrc = avatarFailed
    ? buildInitialsSvgDataUrl(ownerLogin)
    : resolveBestAvatarSrc(avatarDataUrl, avatarUrl, ownerLogin)

  const isTypingDone =
    showAll || prefersReducedMotion || typedCount >= currentLine.length
  const visibleLine =
    showAll || prefersReducedMotion
      ? currentLine
      : currentLine.slice(0, typedCount)

  // Reset and run crisp typewriter reveal with deadpan stand-up beat pauses on "..." and "—"
  useEffect(() => {
    if (!current || showAll || prefersReducedMotion) return
    const targetText = current.lines[spice]
    let pos = 0
    let timeoutId: number | null = null
    let cancelled = false

    const tick = () => {
      if (cancelled) return
      pos += 2
      if (pos >= targetText.length) {
        setTypedCount(targetText.length)
        return
      }
      setTypedCount(pos)
      const chunk = targetText.slice(Math.max(0, pos - 3), pos + 1)
      const isBeat = chunk.includes('...') || chunk.includes('—')
      const delay = isBeat ? 190 : spice === 'brutal' ? 24 : 28
      timeoutId = window.setTimeout(tick, delay)
    }

    timeoutId = window.setTimeout(tick, 40)
    return () => {
      cancelled = true
      if (timeoutId !== null) window.clearTimeout(timeoutId)
    }
  }, [current, spice, replayNonce, showAll, prefersReducedMotion])

  const changeIndex = (next: number) => {
    setTypedCount(0)
    setIndex(next)
  }

  const changeSpice = (nextSpice: RoastSpice) => {
    setTypedCount(0)
    setSpice(nextSpice)
    setReplayNonce((n) => n + 1)
  }

  const handleReact = (itemId: string, reactionId: string) => {
    setReactions((prev) => {
      const itemMap = prev[itemId] ?? {}
      return {
        ...prev,
        [itemId]: {
          ...itemMap,
          [reactionId]: (itemMap[reactionId] ?? 0) + 1,
        },
      }
    })
  }

  const handleCopyThread = async () => {
    const header = `CodeNagri Roast (${spice.toUpperCase()}) — ${targetLabel} [${score}/100 · ${stampLabel}]`
    const body = items
      .map((item, i) => `0${i + 1} [${item.category}] ${item.lines[spice]}`)
      .join('\n')
    try {
      await navigator.clipboard.writeText(`${header}\n\n${body}`)
      setCopiedId('thread')
      toast.success('Roast thread copied — ready for Slack, X, or PR comments')
      window.setTimeout(() => setCopiedId(null), 2000)
    } catch {
      toast.error('Clipboard permission unavailable')
    }
  }

  const handlePin = (item: RoastItem) => {
    if (!onPinRoast) return
    onPinRoast(item.lines[spice])
    setPinnedId(item.id)
    toast.success('Pinned this roast to your downloadable Vastu Card')
  }

  if (items.length === 0) return null

  const activeReactions = current ? reactions[current.id] ?? {} : {}
  const isFinalRound = safeIndex === items.length - 1

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0B0B0E]">
      {/* Top Bar: Real GitHub Avatar + Live Audit Label + Spice Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={initialAvatarSrc}
            alt={`${ownerLogin} avatar`}
            onError={() => {
              if (!avatarFailed) setAvatarFailed(true)
            }}
            className="h-8 w-8 shrink-0 rounded-md border border-white/[0.14] bg-[#141418] object-cover"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                Live Architecture Roast
              </span>
            </div>
            <p className="truncate font-mono text-xs text-zinc-200">
              {targetLabel}
            </p>
          </div>
        </div>

        {/* Segmented Spice Switcher */}
        <div
          role="group"
          aria-label="Roast intensity"
          className="inline-flex items-center rounded-md border border-white/[0.1] bg-[#09090B] p-0.5"
        >
          {SPICE_OPTIONS.map((opt) => {
            const active = spice === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => changeSpice(opt.id)}
                className={`relative cursor-pointer rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#09090B]' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`roast-spice-${ownerLogin}`}
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[4px] bg-[#FAFAFA]"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="relative px-4 py-5 sm:px-6 sm:py-6">
        <AnimatePresence mode="wait">
          {showAll ? (
            <motion.div
              key={`all-${spice}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="divide-y divide-white/[0.07]"
            >
              {items.map((item, idx) => (
                <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em]">
                      <span className="text-zinc-500">0{idx + 1}</span>
                      <span className="text-zinc-300">{item.category}</span>
                      {typeof item.penaltyDelta === 'number' && (
                        <span className="text-red-400">{item.penaltyDelta}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.targetFilePath && onInspectFilePath && (
                        <button
                          type="button"
                          onClick={() => onInspectFilePath(item.targetFilePath!)}
                          className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-zinc-400 transition hover:text-zinc-100"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                      {onPinRoast && (
                        <button
                          type="button"
                          onClick={() => handlePin(item)}
                          className={`inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] transition ${
                            pinnedId === item.id
                              ? 'text-emerald-400'
                              : 'text-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                          <span>{pinnedId === item.id ? 'Pinned' : 'Pin'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-100">
                    {item.lines[spice]}
                  </p>
                </div>
              ))}
            </motion.div>
          ) : (
            current && (
              <motion.div
                key={`round-${current.id}-${spice}-${replayNonce}`}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* Round Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em]">
                    <span className="text-zinc-500">
                      Round 0{safeIndex + 1} / 0{items.length}
                    </span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-zinc-300">{current.category}</span>
                    {typeof current.penaltyDelta === 'number' && (
                      <>
                        <span className="text-zinc-700">·</span>
                        <span className="font-semibold text-red-400">
                          {current.penaltyDelta} pts
                        </span>
                      </>
                    )}
                  </div>

                  {/* Rubber Verdict Stamp on Final Round */}
                  {isFinalRound && isTypingDone && (
                    <motion.span
                      initial={{ opacity: 0, scale: 1.5, rotate: -14 }}
                      animate={{ opacity: 1, scale: 1, rotate: -6 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                      className="inline-block select-none rounded-[4px] border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                      style={{ borderColor: accent, color: accent }}
                    >
                      {stampLabel}
                    </motion.span>
                  )}
                </div>

                {/* Typewriter Stage (Click to finish typing instantly) */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isTypingDone) setTypedCount(currentLine.length)
                  }}
                  className="mt-4 block w-full cursor-pointer border-l-2 py-1 pl-4 text-left"
                  style={{ borderColor: accent }}
                  title={isTypingDone ? undefined : 'Click to reveal full line'}
                >
                  <p className="min-h-[54px] text-base font-medium leading-relaxed text-zinc-100 sm:text-lg">
                    &ldquo;{visibleLine}
                    {!isTypingDone && (
                      <span
                        aria-hidden="true"
                        className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] animate-pulse bg-zinc-200 align-baseline"
                      />
                    )}
                    {isTypingDone && '\u201d'}
                  </p>
                </button>

                {/* Evidence Strip + Inspect Culprit */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pl-4">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                    <span>Evidence:</span>
                    <span className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-zinc-300">
                      {current.evidenceLabel}
                    </span>
                    {current.targetFilePath && onInspectFilePath && (
                      <button
                        type="button"
                        onClick={() => onInspectFilePath(current.targetFilePath!)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-white/[0.12] px-2 py-0.5 text-zinc-200 transition hover:border-white/25 hover:text-white"
                      >
                        <span>Inspect file</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {onPinRoast && (
                    <button
                      type="button"
                      onClick={() => handlePin(current)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                        pinnedId === current.id
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/[0.1] text-zinc-400 hover:border-white/25 hover:text-zinc-100'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                      <span>{pinnedId === current.id ? 'Pinned to Card' : 'Pin to Card'}</span>
                    </button>
                  )}
                </div>

                {/* Tactile Reactions */}
                <div className="mt-5 flex flex-wrap items-center gap-2 pl-4">
                  {REACTIONS.map((r) => {
                    const count = activeReactions[r.id] ?? 0
                    return (
                      <motion.button
                        key={r.id}
                        type="button"
                        whileTap={{ scale: 0.92, rotate: r.id === 'real' ? -6 : 3 }}
                        onClick={() => handleReact(current.id, r.id)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition ${
                          count > 0
                            ? 'border-white/25 bg-white/[0.08] text-zinc-100'
                            : 'border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                        }`}
                      >
                        <span>{r.emoji}</span>
                        <span>{r.label}</span>
                        {count > 0 && (
                          <span className="font-mono text-[10px] text-zinc-300">
                            {count}
                          </span>
                        )}
                      </motion.button>
                    )
                  })}
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>

      {/* Footer Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-1.5">
          {!showAll && (
            <>
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => changeIndex(Math.max(0, safeIndex - 1))}
                aria-label="Previous roast"
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.09] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  changeIndex(safeIndex < items.length - 1 ? safeIndex + 1 : 0)
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] transition hover:bg-zinc-200"
              >
                <span>{safeIndex < items.length - 1 ? 'Next Roast' : 'Restart'}</span>
                <ArrowRight className="h-3 w-3" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setTypedCount(0)
                  setReplayNonce((n) => n + 1)
                }}
                aria-label="Replay typing animation"
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-white/[0.09] p-1 text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
                title="Replay typing"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {/* Round progress dots */}
          {!showAll && (
            <div className="ml-2 flex items-center gap-1">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeIndex(idx)}
                  aria-label={`Jump to roast ${idx + 1}`}
                  className="h-1.5 cursor-pointer rounded-full transition-all"
                  style={{
                    width: idx === safeIndex ? 16 : 6,
                    backgroundColor:
                      idx === safeIndex ? accent : 'rgba(255,255,255,0.16)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.09] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-white/20 hover:text-white"
          >
            <List className="h-3 w-3" />
            <span>{showAll ? 'Stage View' : 'All Lines'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyThread()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.09] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-white/20 hover:text-white"
          >
            {copiedId === 'thread' ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>{copiedId === 'thread' ? 'Copied' : 'Copy Thread'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
