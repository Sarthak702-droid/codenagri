import type { RecentAudit, VerdictTone } from '../types/repo'

const STORAGE_KEY = 'codenagri.recentAudits.v1'
const MAX_ITEMS = 6

export function loadRecentAudits(): RecentAudit[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((item): item is RecentAudit => {
        if (!item || typeof item !== 'object') return false
        const candidate = item as Record<string, unknown>
        return (
          typeof candidate.fullName === 'string' &&
          typeof candidate.score === 'number' &&
          (candidate.verdictTone === 'emerald' ||
            candidate.verdictTone === 'gold' ||
            candidate.verdictTone === 'crimson') &&
          typeof candidate.auditedAt === 'number'
        )
      })
      .slice(0, MAX_ITEMS)
  } catch {
    return []
  }
}

export function saveRecentAudit(entry: {
  fullName: string
  score: number
  verdictTone: VerdictTone
  kind?: 'repo' | 'profile'
  avatarUrl?: string
}): RecentAudit[] {
  const existing = loadRecentAudits()
  const lower = entry.fullName.toLowerCase()
  const next: RecentAudit[] = [
    {
      fullName: entry.fullName,
      score: entry.score,
      verdictTone: entry.verdictTone,
      auditedAt: Date.now(),
      kind: entry.kind,
      avatarUrl: entry.avatarUrl,
    },
    ...existing.filter((item) => item.fullName.toLowerCase() !== lower),
  ].slice(0, MAX_ITEMS)

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  return next
}
