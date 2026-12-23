import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'

interface RadarLoaderProps {
  repoLabel: string | null
  mode?: 'repo' | 'profile'
}

const REPO_SCAN_STEPS = [
  'Fetching repository metadata',
  'Reading recursive git tree',
  'Filtering binary and asset bloat',
  'Computing deterministic Vastu score',
  'Building plot layout',
] as const

const PROFILE_SCAN_STEPS = [
  'Fetching GitHub profile & avatar',
  'Surveying public repositories',
  'Reading recent commit activity',
  'Mapping languages & shipped work',
  'Generating Developer Vastu KPIs',
] as const

export function RadarLoader({ repoLabel, mode = 'repo' }: RadarLoaderProps) {
  const [activeStep, setActiveStep] = useState(0)
  const steps = mode === 'profile' ? PROFILE_SCAN_STEPS : REPO_SCAN_STEPS

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStep((prev) => Math.min(steps.length - 1, prev + 1))
    }, 620)
    return () => window.clearInterval(timer)
  }, [steps.length])

  return (
    <div className="mx-auto w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#0E0E11] p-7">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-zinc-500">
            {mode === 'profile' ? 'Auditing developer profile' : 'Auditing repository'}
          </p>
          {repoLabel && (
            <p className="mt-1 truncate font-mono text-base font-medium text-zinc-100">
              {repoLabel}
            </p>
          )}
        </div>
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-400" />
      </div>

      {/* Minimal horizontal scan bar */}
      <div className="relative mt-5 h-px w-full overflow-hidden bg-white/[0.08]">
        <div className="scan-bar h-full w-1/3 bg-gradient-to-r from-transparent via-zinc-200 to-transparent" />
      </div>

      <ul className="mt-5 space-y-2.5">
        {steps.map((label, idx) => {
          const done = idx < activeStep
          const current = idx === activeStep
          return (
            <li
              key={label}
              className={`flex items-center gap-2.5 text-xs transition-colors duration-200 ${
                done
                  ? 'text-zinc-400'
                  : current
                    ? 'text-zinc-100'
                    : 'text-zinc-600'
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {done ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : current ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-100" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-zinc-700" />
                )}
              </span>
              <span>{label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
