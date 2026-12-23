import type { FileEntry, RepoMetadata, ZoneId, ZoneMeta } from '../types/repo'

export const ZONE_ORDER: readonly ZoneId[] = ['loft', 'corporate', 'traffic', 'bunker']

export const ZONE_META: Record<ZoneId, ZoneMeta> = {
  loft: {
    id: 'loft',
    label: 'Koramangala Startup Loft',
    shortLabel: 'Startup Lofts',
    color: '#10B981',
    bgTint: 'rgba(16, 185, 129, 0.14)',
    rule: '< 5 KB',
  },
  corporate: {
    id: 'corporate',
    label: 'Whitefield Corporate Block',
    shortLabel: 'Corporate Blocks',
    color: '#F59E0B',
    bgTint: 'rgba(245, 158, 11, 0.14)',
    rule: '5–20 KB',
  },
  traffic: {
    id: 'traffic',
    label: 'Silk Board Traffic Jam Zone',
    shortLabel: 'Traffic Jams',
    color: '#EF4444',
    bgTint: 'rgba(239, 68, 68, 0.14)',
    rule: '> 20 KB',
  },
  bunker: {
    id: 'bunker',
    label: 'Lost /utils Bunker',
    shortLabel: 'Bunkers',
    color: '#52525B',
    bgTint: 'rgba(82, 82, 91, 0.22)',
    rule: 'Depth ≥ 5',
  },
}

const LOFT_THRESHOLD_BYTES = 5 * 1024
const CORPORATE_THRESHOLD_BYTES = 20 * 1024

export function getFolderDepth(path: string): number {
  const normalized = path.replace(/^\/+|\/+$/g, '')
  if (!normalized) return 0
  const segments = normalized.split('/').filter(Boolean)
  return Math.max(0, segments.length - 1)
}

export function classifyFile(sizeBytes: number, depth: number): ZoneMeta {
  if (depth >= 5) {
    return ZONE_META.bunker
  }
  if (sizeBytes < LOFT_THRESHOLD_BYTES) {
    return ZONE_META.loft
  }
  if (sizeBytes <= CORPORATE_THRESHOLD_BYTES) {
    return ZONE_META.corporate
  }
  return ZONE_META.traffic
}

export function formatKb(sizeBytes: number): string {
  const kb = sizeBytes / 1024
  if (kb >= 100) {
    return `${Math.round(kb)} KB`
  }
  return `${kb.toFixed(1)} KB`
}

export function formatStarCount(stars: number): string {
  if (stars >= 1_000_000) {
    return `${(stars / 1_000_000).toFixed(1)}M`
  }
  if (stars >= 1000) {
    const k = stars / 1000
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}k`
  }
  return stars.toLocaleString()
}

export function getFilePrescription(entry: FileEntry, avgSizeKb: number): string {
  const isBloated = entry.sizeBytes > CORPORATE_THRESHOLD_BYTES
  if (entry.depth >= 5 && isBloated) {
    return 'Double whammy: buried deep in a /utils bunker AND over 20 KB. Flatten its folder path first, then split into smaller focused modules.'
  }
  if (entry.depth >= 5) {
    return `Sitting ${entry.depth} folders deep. Consider promoting reusable modules closer to src/ or collapsing redundant wrapper directories.`
  }
  if (isBloated) {
    const ratio = avgSizeKb > 0 ? Math.round(entry.sizeKb / avgSizeKb) : 0
    const comparison = ratio >= 3 ? ` (~${ratio}× repo average)` : ''
    return `Heavy Silk Board plot${comparison}. Extract helpers, types, or test fixtures into sibling files so reviews stay snappy.`
  }
  if (entry.zone === 'corporate') {
    return 'Reasonable Whitefield-sized module. Keep an eye on new logic so it does not quietly tip past the 20 KB Silk Board line.'
  }
  return 'Crisp Koramangala Startup Loft file — easy to scan, quick to review, and great for repo Vastu.'
}

export function buildGitHubBlobUrl(
  metadata: Pick<RepoMetadata, 'owner' | 'repo' | 'defaultBranch'>,
  path: string,
): string {
  const encodedBranch = metadata.defaultBranch
    .split('/')
    .map(encodeURIComponent)
    .join('/')
  const encodedPath = path
    .replace(/^\/+/, '')
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/')
  return `https://github.com/${encodeURIComponent(metadata.owner)}/${encodeURIComponent(metadata.repo)}/blob/${encodedBranch}/${encodedPath}`
}
