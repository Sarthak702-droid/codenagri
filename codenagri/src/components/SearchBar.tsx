import type { FormEvent } from 'react'
import { ArrowRight, Command, Loader2, Search } from 'lucide-react'

interface SearchBarProps {
  value: string
  onChange: (val: string) => void
  onSubmit: (repoInput: string) => void
  isLoading: boolean
  activePreset?: string | null
  compact?: boolean
  onOpenPalette?: () => void
}

const PRESETS = ['facebook/react', 'vercel/next.js', 'lodash/lodash'] as const

export function SearchBar({
  value,
  onChange,
  onSubmit,
  isLoading,
  activePreset = null,
  compact = false,
  onOpenPalette,
}: SearchBarProps) {
  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isLoading) return
    onSubmit(value)
  }

  const handlePresetClick = (preset: string) => {
    if (isLoading) return
    onChange(preset)
    onSubmit(preset)
  }

  const normalizedActive = activePreset?.trim().toLowerCase() ?? null

  return (
    <div className={compact ? 'w-full' : 'mx-auto w-full max-w-xl'}>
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
            placeholder={
              compact
                ? 'owner/repo or https://github.com/owner/repo'
                : 'owner/repo or GitHub URL'
            }
            aria-label="GitHub repository owner/repo or URL"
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
              <span>Mapping</span>
            </>
          ) : (
            <>
              <span>Map Repo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <div
        className={
          compact
            ? 'mt-2 flex flex-wrap items-center gap-2'
            : 'mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2'
        }
      >
        <span className="text-[11px] text-zinc-600">Try:</span>
        {PRESETS.map((preset) => {
          const isActive = normalizedActive === preset.toLowerCase()
          return (
            <button
              key={preset}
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
              {preset}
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
