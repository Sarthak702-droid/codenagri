import type { DeveloperAnalysis, ProfileTemplateId, VerdictTone } from '../../types/repo'

export interface TemplateMeta {
  id: ProfileTemplateId
  name: string
  subtitle: string
  swatchBg: string
  swatchAccent: string
  swatchText: string
}

export const PROFILE_TEMPLATES: ReadonlyArray<TemplateMeta> = [
  {
    id: 'obsidian',
    name: 'Obsidian Architectural',
    subtitle: 'Matte dark hairline studio card',
    swatchBg: '#09090B',
    swatchAccent: '#10B981',
    swatchText: '#FAFAFA',
  },
  {
    id: 'editorial',
    name: 'Editorial Daylight',
    subtitle: 'Clean Swiss light portfolio sheet',
    swatchBg: '#FAFAFA',
    swatchAccent: '#18181B',
    swatchText: '#18181B',
  },
  {
    id: 'bento',
    name: 'Linear Bento',
    subtitle: 'Modular executive dashboard grid',
    swatchBg: '#0D0D11',
    swatchAccent: '#3B82F6',
    swatchText: '#F4F4F5',
  },
  {
    id: 'terminal',
    name: 'Executive Terminal',
    subtitle: 'Monochrome developer CLI dossier',
    swatchBg: '#0A0D0B',
    swatchAccent: '#34D399',
    swatchText: '#D4D4D8',
  },
]

export const TONE_HEX: Record<
  VerdictTone,
  { accent: string; softBg: string; softBorder: string; lightText: string; darkText: string }
> = {
  emerald: {
    accent: '#10B981',
    softBg: 'rgba(16, 185, 129, 0.14)',
    softBorder: 'rgba(16, 185, 129, 0.36)',
    lightText: '#047857',
    darkText: '#6EE7B7',
  },
  gold: {
    accent: '#F59E0B',
    softBg: 'rgba(245, 158, 11, 0.14)',
    softBorder: 'rgba(245, 158, 11, 0.36)',
    lightText: '#B45309',
    darkText: '#FCD34D',
  },
  crimson: {
    accent: '#EF4444',
    softBg: 'rgba(239, 68, 68, 0.14)',
    softBorder: 'rgba(239, 68, 68, 0.36)',
    lightText: '#B91C1C',
    darkText: '#FCA5A5',
  },
}

export function formatShortNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1000) {
    const k = n / 1000
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}k`
  }
  return n.toLocaleString()
}

export function getSparkBars(analysis: DeveloperAnalysis, take = 24): number[] {
  const slice = analysis.dailyActivity.slice(-take)
  const max = Math.max(1, ...slice.map((d) => d.commits || d.events))
  return slice.map((d) => {
    const value = d.commits > 0 ? d.commits : d.events * 0.45
    if (value <= 0) return 0.12
    return Math.max(0.2, Math.min(1, value / max))
  })
}
