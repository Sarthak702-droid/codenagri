import { useState, type FormEvent } from 'react'
import { ArrowRight, Command, KeyRound, Loader2, Search, X } from 'lucide-react'
import type { SearchMode } from '../types/repo'

interface SearchBarProps {
  value: string
  onChange: (val: string) => void
  onSubmit: (repoInput: string, modeOverride?: SearchMode) => void
  isLoading: boolean
  activePreset?: string | null
  compact?: boolean
  onOpenPalette?: () => void
  mode?: SearchMode
  onChangeMode?: (mode: SearchMode) => void
  hasToken?: boolean
  onSaveToken?: (token: string) => void
}

const PRESETS: ReadonlyArray<{ label: string; value: string; kind: 'profile' | 'repo' }> = [
  { label: '@Sarthak702-droid', value: 'Sarthak702-droid', kind: 'profile' },
  { label: '@torvalds', value: 'torvalds', kind: 'profile' },
  { label: 'facebook/react', value: 'facebook/react', kind: 'repo' },
  { label: 'lodash/lodash', value: 'lodash/lodash', kind: 'repo' },
]

export function SearchBar({
  value,
  onChange,
  onSubmit,
  isLoading,
  activePreset = null,
  compact = false,
  onOpenPalette,
  mode = 'auto',
  onChangeMode,
  hasToken = false,
  onSaveToken,
}: SearchBarProps) {
  const [tokenOpen, setTokenOpen] = useState(false)
  const [tokenDraft, setTokenDraft] = useState('')

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isLoading) return
    onSubmit(value)
  }

  const handlePresetClick = (preset: { value: string; kind: 'profile' | 'repo' }) => {
    if (isLoading) return
    onChange(preset.value)
    onSubmit(preset.value, preset.kind)
  }

  const handleSaveToken = () => {
    if (!onSaveToken) return
    onSaveToken(tokenDraft.trim())
    setTokenDraft('')
    setTokenOpen(false)
  }

  const normalizedActive = activePreset?.trim().toLowerCase() ?? null

  const placeholder =
    mode === 'profile'
      ? compact
        ? 'GitHub username or github.com/username'
        : 'GitHub username, @id, or profile URL'
      : mode === 'repo'
        ? compact
          ? 'owner/repo or https://github.com/owner/repo'
          : 'owner/repo or GitHub repository URL'
        : compact
          ? 'username, @id, owner/repo, or GitHub URL'
          : 'GitHub ID (@user) or owner/repo'

  return (
    <div className={compact ? 'relative w-full' : 'relative mx-auto w-full max-w-xl'}>
      {!compact && onChangeMode && (
        <div className="mb-2.5 flex items-center justify-center gap-1">
          {(
            [
              { id: 'auto', label: 'Auto' },
              { id: 'profile', label: 'Profile / ID' },
              { id: 'repo', label: 'Repo Audit' },
            ] as const
          ).map((item) => {
            const active = mode === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeMode(item.id)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-white/25 bg-white/[0.1] text-zinc-100'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        className={
          compact
            ? 'flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111114] p-1 pl-3 transition-colors focus-within:border-white/25'
            : 'flex flex-col items-stretch gap-2 rounded-xl border border-white/[0.12] bg-[#111114] p-1.5 pl-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.4)] transition-colors focus-within:border-white/30 sm:flex-row sm:items-center'
        }
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Search
            className={
              compact
                ? 'h-3.5 w-3.5 shrink-0 text-zinc-500'
                : 'h-4 w-4 shrink-0 text-zinc-500'
            }
          />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label="GitHub username or repository owner/repo"
            autoComplete="off"
            spellCheck={false}
            disabled={isLoading}
            className={
              compact
                ? 'w-full bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none disabled:opacity-60'
                : 'w-full bg-transparent py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none disabled:opacity-60'
            }
          />
        </div>

        {onSaveToken && (
          <button
            type="button"
            onClick={() => setTokenOpen((o) => !o)}
            title={
              hasToken
                ? 'GitHub session token active (click to manage)'
                : 'Optional GitHub token (lifts 60 req/hr limit)'
            }
            aria-label="Manage optional GitHub token"
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border p-1.5 transition ${
              hasToken
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-white/[0.08] bg-white/[0.03] text-zinc-500 hover:border-white/20 hover:text-zinc-200'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className={
            compact
              ? 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#09090B] transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60'
              : 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#FAFAFA] px-4 py-2 text-sm font-medium text-[#09090B] transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60'
          }
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Scanning</span>
            </>
          ) : (
            <>
              <span>{mode === 'repo' ? 'Map Repo' : 'Analyze'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      {/* Optional Session Token Popover */}
      {tokenOpen && onSaveToken && (
        <div className="absolute right-0 z-40 mt-2 w-full max-w-sm rounded-xl border border-white/15 bg-[#101014] p-3.5 text-left shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-zinc-100">
              Optional GitHub Token
            </p>
            <button
              type="button"
              onClick={() => setTokenOpen(false)}
              className="cursor-pointer text-zinc-500 hover:text-zinc-200"
              aria-label="Close token popover"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
            Stored only in <code className="font-mono text-zinc-300">sessionStorage</code> (cleared when the tab closes). Lifts the unauthenticated 60 req/hr limit for deeper scans.
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="password"
              value={tokenDraft}
              onChange={(e) => setTokenDraft(e.target.value)}
              placeholder={hasToken ? 'Token active — paste new to replace' : 'ghp_... or github_pat_...'}
              className="min-w-0 flex-1 rounded-lg border border-white/12 bg-black/40 px-2.5 py-1.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/40 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveToken}
              className="shrink-0 cursor-pointer rounded-lg bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#09090B] hover:bg-zinc-200"
            >
              Save
            </button>
          </div>
          {hasToken && (
            <button
              type="button"
              onClick={() => {
                onSaveToken('')
                setTokenOpen(false)
              }}
              className="mt-2 cursor-pointer text-[11px] text-red-400 hover:text-red-300"
            >
              Clear active session token
            </button>
          )}
        </div>
      )}

      <div
        className={
          compact
            ? 'mt-2 flex flex-wrap items-center gap-x-3 gap-y-1'
            : 'mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2'
        }
      >
        <span className="text-[11px] text-zinc-600">Try:</span>
        {PRESETS.map((preset) => {
          const isActive = normalizedActive === preset.value.toLowerCase()
          return (
            <button
              key={preset.value}
              type="button"
              disabled={isLoading}
              onClick={() => handlePresetClick(preset)}
              aria-pressed={isActive}
              className={`cursor-pointer font-mono text-xs transition disabled:cursor-not-allowed disabled:opacity-50 ${
                isActive
                  ? 'text-zinc-100 underline decoration-white/30 underline-offset-4'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {preset.label}
            </button>
          )
        })}

        {onOpenPalette && compact && (
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Open command palette"
            className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
          >
            <Command className="h-3 w-3" />
            <span>K</span>
          </button>
        )}
      </div>
    </div>
  )
}
