export type ZoneId = 'loft' | 'corporate' | 'traffic' | 'bunker'

export type VerdictTone = 'emerald' | 'gold' | 'crimson'

export type AnalysisStage = 'metadata' | 'tree' | 'scoring'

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
  ownerAvatarUrl?: string
  ownerAvatarDataUrl?: string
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

export type RoastSpice = 'mild' | 'medium' | 'brutal'

export interface RoastItem {
  id: string
  category: string
  evidenceLabel: string
  penaltyDelta?: number
  targetFilePath?: string
  lines: Record<RoastSpice, string>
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
  roastItems: RoastItem[]
}

export type WorkspaceTab = 'map' | 'analytics' | 'explorer' | 'card'

export type MapMode = 'treemap' | 'sunburst'

export interface RecentAudit {
  fullName: string
  score: number
  verdictTone: VerdictTone
  auditedAt: number
  kind?: 'repo' | 'profile'
  avatarUrl?: string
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

/* ─── GitHub Developer Profile & Template Studio Types ─── */

export type SearchMode = 'auto' | 'repo' | 'profile'

export type ProfileTemplateId = 'obsidian' | 'editorial' | 'bento' | 'terminal'

export type TemplateDensity = 'compact' | 'detailed'

export type ProfileWorkspaceTab = 'templates' | 'languages' | 'commits'

export interface GitHubUserProfile {
  login: string
  name: string | null
  avatarUrl: string
  avatarDataUrl: string
  bio: string | null
  company: string | null
  location: string | null
  blog: string | null
  twitterUsername: string | null
  followers: number
  following: number
  publicRepos: number
  publicGists: number
  createdAt: string
  htmlUrl: string
}

export interface ProfileRepoSummary {
  name: string
  fullName: string
  description: string | null
  htmlUrl: string
  language: string
  languagesBytes: Record<string, number>
  stargazersCount: number
  forksCount: number
  sizeKb: number
  isFork: boolean
  isArchived: boolean
  topics: string[]
  pushedAt: string
  updatedAt: string
  defaultBranch: string
  recentCommitsCount: number
  recentCommitMessages: string[]
}

export interface LanguageWorkBucket {
  language: string
  color: string
  bytes: number
  sharePct: number
  repoCount: number
  totalStars: number
  totalForks: number
  commitCount: number
  projects: ProfileRepoSummary[]
  sampleWorkBullets: string[]
}

export interface CommitHighlight {
  sha: string
  repoFullName: string
  message: string
  date: string
  url: string
  primaryLanguage: string
  languageColor: string
}

export interface DailyActivityPoint {
  date: string
  label: string
  commits: number
  events: number
}

export interface DeveloperKpiMetrics {
  totalStars: number
  totalForks: number
  originalRepos: number
  forkedRepos: number
  archivedRepos: number
  totalLanguages: number
  recentCommits: number
  activeDays: number
  longestStreak: number
  currentStreak: number
  topLanguage: string
  avgRepoSizeKb: number
  accountAgeYears: number
  impactRatio: number
  documentedReposPct: number
}

export interface DeveloperVastuBreakdownItem {
  label: string
  points: number
  maxPoints: number
  detail: string
}

export interface DeveloperAnalysis {
  profile: GitHubUserProfile
  repos: ProfileRepoSummary[]
  languages: LanguageWorkBucket[]
  commits: CommitHighlight[]
  dailyActivity: DailyActivityPoint[]
  kpis: DeveloperKpiMetrics
  vastuScore: number
  verdict: string
  verdictTone: VerdictTone
  breakdown: DeveloperVastuBreakdownItem[]
  insights: string[]
  roastItems: RoastItem[]
  eventsWindowDays: number
  deepScanCompleted: boolean
  fromCache?: boolean
  apiCallsUsed: number
  scannedAt: number
}
