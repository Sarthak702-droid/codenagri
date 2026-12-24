import { Check, Loader2 } from 'lucide-react'
import type { AnalysisStage } from '../types/repo'

interface RadarLoaderProps {
  repoLabel: string | null
  mode?: 'repo' | 'profile'
  stage?: AnalysisStage
}

const REPO_SCAN_STEPS: ReadonlyArray<{ id: AnalysisStage; label: string }> = [
  { id: 'metadata', label: 'Fetching repository metadata' },
  { id: 'tree', label: 'Downloading recursive git tree' },
  { id: 'scoring', label: 'Scoring files & building plot layout' },
]

const PROFILE_SCAN_STEPS: ReadonlyArray<{ id: AnalysisStage; label: string }> = [
  { id: 'metadata', label: 'Fetching GitHub profile & repositories' },
  { id: 'tree', label: 'Scanning languages & commit activity' },
  { id: 'scoring', label: 'Computing Developer Vastu KPIs' },
]

const STAGE_INDEX: Record<AnalysisStage, number> = {
  metadata: 0,
  tree: 1,
  scoring: 2,
}

export function RadarLoader({
  repoLabel,
  mode = 'repo',
  stage = 'metadata',
}: RadarLoaderProps) {
  const steps = mode === 'profile' ? PROFILE_SCAN_STEPS : REPO_SCAN_STEPS
  const activeStep = STAGE_INDEX[stage] ?? 0

  return (
    <div className="mx-auto w-full max-w-lg rounded-xl border border-white/[0.1] bg-[#101013] p-7">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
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
        <div className="scan-bar h-full w-1/3 bg-zinc-200" />
      </div>

      <ul className="mt-5 space-y-2.5">
        {steps.map((step, idx) => {
          const done = idx < activeStep
          const current = idx === activeStep
          return (
            <li
              key={step.id}
              className={`flex items-center gap-2.5 text-xs transition-colors duration-150 ${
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
              <span>{step.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
