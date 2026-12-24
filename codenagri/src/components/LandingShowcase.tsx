import { ZONE_META, ZONE_ORDER } from '../lib/zones'
import type { ZoneId } from '../types/repo'

const ZONE_INDEX: Record<
  ZoneId,
  { num: string; summary: string; example: string }
> = {
  loft: {
    num: '01',
    summary: 'Crisp, single-purpose modules you can review before your filter coffee cools.',
    example: 'packages/react/index.js',
  },
  corporate: {
    num: '02',
    summary: 'Mid-sized domain blocks pulling real weight before bloat creeps in.',
    example: 'packages/react/src/ReactHooks.js',
  },
  traffic: {
    num: '03',
    summary: 'Files past 20 KB that stall PR reviews like Silk Board on a rainy Friday.',
    example: 'dist/lodash.js · 533 KB',
  },
  bunker: {
    num: '04',
    summary: 'Utilities buried five or more folders deep where even Swiggy refuses delivery.',
    example: 'a/b/c/d/e/helper.ts · d6',
  },
}

export function LandingShowcase() {
  return (
    <div className="py-14 sm:py-16">
      <section aria-label="Zoning Classification">
        <div className="mb-8 max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500">
            Zoning Legend
          </p>
          <h2 className="font-display mt-2 text-xl font-extrabold tracking-tight text-zinc-50 sm:text-2xl">
            Four Bengaluru tech-park zones. Zero mercy.
          </h2>
        </div>

        <div className="grid grid-cols-1 border-t border-white/[0.1] sm:grid-cols-2 lg:grid-cols-4">
          {ZONE_ORDER.map((zoneId, idx) => {
            const meta = ZONE_META[zoneId]
            const extra = ZONE_INDEX[zoneId]
            return (
              <div
                key={zoneId}
                className={`flex flex-col justify-between border-b border-white/[0.1] py-6 sm:px-6 ${
                  idx === 0 ? 'lg:pl-0' : ''
                } ${idx === 3 ? 'lg:pr-0' : ''} ${
                  idx % 2 === 1 ? 'sm:border-l' : ''
                } ${idx > 0 ? 'lg:border-l' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-zinc-600">
                      {extra.num}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {meta.rule}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: meta.color }}
                    />
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {meta.shortLabel}
                    </h3>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {extra.summary}
                  </p>
                </div>

                <p className="mt-5 truncate font-mono text-[11px] text-zinc-500">
                  {extra.example}
                </p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
