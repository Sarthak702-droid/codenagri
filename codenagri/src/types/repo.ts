export type ZoneId = 'loft' | 'corporate' | 'traffic' | 'bunker'

export type VerdictTone = 'emerald' | 'gold' | 'crimson'

export interface ZoneMeta {
  id: ZoneId
  label: string
  shortLabel: string
  color: string
  bgTint: string
  rule: string
}

export interface RepoMetadata {
  owner: string
  repo: string
  fullName: string
  defaultBranch: string
  stars: number
  description: string | null
  htmlUrl: string
}

export interface FileEntry {
  path: string
  name: string
  sizeBytes: number
  sizeKb: number
  depth: number
  zone: ZoneId
  zoneLabel: string
  color: string
}

export interface LockfileEntry {
  path: string
  name: string
  sizeBytes: number
  sizeKb: number
}

export interface TreemapNode {
  name: string
  children?: TreemapNode[]
  value?: number
  path?: string
  depth?: number
  zone?: ZoneId
  zoneLabel?: string
  color?: string
  sizeBytes?: number
  fileCount?: number
}

export interface ZoneCounts {
  loft: number
  corporate: number
  traffic: number
  bunker: number
}

export interface VastuPenalty {
  label: string
  delta: number
  detail: string
}

export interface VastuReport {
  score: number
  verdict: string
  verdictTone: VerdictTone
  zoneCounts: ZoneCounts
  avgSizeKb: number
  bloatedCount: number
  maxDepth: number
  deepestPath: string | null
  largestFile: FileEntry | null
  hasReadme: boolean
  totalLockfileKb: number
  giantLockfiles: LockfileEntry[]
  giantConfigs: FileEntry[]
  penalties: VastuPenalty[]
  roasts: string[]
}

export type WorkspaceTab = 'map' | 'analytics' | 'explorer'

export type MapMode = 'treemap' | 'sunburst'

export interface RecentAudit {
  fullName: string
  score: number
  verdictTone: VerdictTone
  auditedAt: number
}

export interface RepoAnalysis {
  metadata: RepoMetadata
  tree: TreemapNode
  files: FileEntry[]
  totalFiles: number
  renderedFiles: number
  excludedBinaryCount: number
  truncated: boolean
  lockfiles: LockfileEntry[]
  vastu: VastuReport
  fromCache?: boolean
}

export type GitHubErrorKind =
  | 'invalid_input'
  | 'not_found'
  | 'private_or_forbidden'
  | 'rate_limit'
  | 'empty_repo'
  | 'network'
