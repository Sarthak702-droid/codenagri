import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { AlertCircle, Check, Download, Link2, Loader2, Sparkles } from 'lucide-react'
import type {
  DeveloperAnalysis,
  ProfileTemplateId,
  TemplateDensity,
} from '../types/repo'
import { celebrateCardExport } from '../lib/celebrate'
import { SpotlightCard } from './SpotlightCard'
import { PROFILE_TEMPLATES } from './templates/templateUtils'
import { ObsidianTemplate } from './templates/ObsidianTemplate'
import { EditorialTemplate } from './templates/EditorialTemplate'
import { BentoTemplate } from './templates/BentoTemplate'
import { TerminalTemplate } from './templates/TerminalTemplate'

interface ProfileTemplateStudioProps {
  analysis: DeveloperAnalysis
  selectedTemplate: ProfileTemplateId
  onSelectTemplate: (id: ProfileTemplateId) => void
  onCopyShareLink: () => void
  exportTrigger?: number
}

type ExportStatus = 'idle' | 'exporting' | 'downloaded' | 'error'

export function ProfileTemplateStudio({
  analysis,
  selectedTemplate,
  onSelectTemplate,
  onCopyShareLink,
  exportTrigger = 0,
}: ProfileTemplateStudioProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const resetTimerRef = useRef<number | null>(null)
  const lastTriggerRef = useRef(exportTrigger)

  const [density, setDensity] = useState<TemplateDensity>('detailed')
  const [status, setStatus] = useState<ExportStatus>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const handleDownload = async () => {
    if (!cardRef.current || status === 'exporting') return
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }

    setStatus('exporting')
    setErrorMsg(null)

    try {
      const bgColor = selectedTemplate === 'editorial' ? '#FAFAFA' : '#09090B'
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: bgColor,
        cacheBust: true,
      })

      const filename = `${analysis.profile.login}-${selectedTemplate}-codenagri.png`
      const link = document.createElement('a')
      link.download = filename
      link.href = dataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setStatus('downloaded')
      celebrateCardExport()
      toast.success(`Exported ${filename}`)
      resetTimerRef.current = window.setTimeout(() => setStatus('idle'), 2400)
    } catch {
      setStatus('error')
      setErrorMsg('Could not export the PNG card in this browser. Try another template or retry.')
      toast.error('Failed to export PNG template')
    }
  }

  useEffect(() => {
    if (exportTrigger > lastTriggerRef.current) {
      lastTriggerRef.current = exportTrigger
      void handleDownload()
    }
  })

  return (
    <SpotlightCard className="rounded-2xl p-5 sm:p-6">
      {/* Studio Controls Header */}
      <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              Premium Vastu Card Studio
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            Includes @{analysis.profile.login}&apos;s GitHub photo, KPIs, languages &amp; shipped work — ready to download at 2× PNG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Density Toggle */}
          <div className="inline-flex items-center rounded-xl border border-white/10 bg-black/35 p-0.5">
            {(
              [
                { id: 'compact', label: 'Compact' },
                { id: 'detailed', label: 'Detailed' },
              ] as const
            ).map((opt) => {
              const active = density === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDensity(opt.id)}
                  className={`relative cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    active ? 'text-[#09090B]' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="template-density-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#FAFAFA]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={onCopyShareLink}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white"
          >
            <Link2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={status === 'exporting'}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-65 sm:text-sm ${
              status === 'downloaded'
                ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border border-white/20 bg-[#FAFAFA] text-[#09090B] hover:bg-zinc-200'
            }`}
          >
            {status === 'exporting' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Exporting…</span>
              </>
            ) : status === 'downloaded' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Saved PNG</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>Download 2× PNG</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4-Card Template Picker */}
      <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {PROFILE_TEMPLATES.map((tpl) => {
          const active = selectedTemplate === tpl.id
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              aria-pressed={active}
              className={`group flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-white/35 bg-white/[0.08] shadow-sm'
                  : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
              }`}
            >
              {/* Miniature Swatch */}
              <span
                className="flex h-10 w-12 shrink-0 flex-col justify-between rounded-lg border p-1.5"
                style={{
                  backgroundColor: tpl.swatchBg,
                  borderColor: 'rgba(255,255,255,0.16)',
                }}
              >
                <span
                  className="h-1.5 w-5 rounded-full"
                  style={{ backgroundColor: tpl.swatchAccent }}
                />
                <span
                  className="h-1 w-full rounded-full opacity-40"
                  style={{ backgroundColor: tpl.swatchText }}
                />
              </span>

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-zinc-100">
                  {tpl.name}
                </p>
                <p className="truncate text-[10px] text-zinc-500">
                  {tpl.subtitle}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {status === 'error' && errorMsg && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Animated Live Export Surface */}
      <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-[#070709] p-3 sm:p-6">
        <div className="mx-auto w-full min-w-[320px] max-w-[820px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedTemplate}-${density}`}
              ref={cardRef}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {selectedTemplate === 'obsidian' && (
                <ObsidianTemplate analysis={analysis} density={density} />
              )}
              {selectedTemplate === 'editorial' && (
                <EditorialTemplate analysis={analysis} density={density} />
              )}
              {selectedTemplate === 'bento' && (
                <BentoTemplate analysis={analysis} density={density} />
              )}
              {selectedTemplate === 'terminal' && (
                <TerminalTemplate analysis={analysis} density={density} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </SpotlightCard>
  )
}
