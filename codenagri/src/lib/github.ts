import type {
  AnalysisStage,
  FileEntry,
  GitHubErrorKind,
  LockfileEntry,
  RepoAnalysis,
  RepoMetadata,
  TreemapNode,
} from '../types/repo';
import { analyzeVastu } from './vastu';
import { fetchAvatarDataUrl } from './avatar';
import { classifyFile, getFolderDepth } from './zones';

const GITHUB_API_BASE = 'https://api.github.com';
const MAX_TREEMAP_LEAVES = 250;
const GIANT_CONFIG_BYTES = 20 * 1024;
const REQUEST_TIMEOUT_MS = 25_000;
const SESSION_CACHE_PREFIX = 'codenagri.analysis.v3:';
const SESSION_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const SESSION_CACHE_MAX_BYTES = 1_500_000; // ~1.5 MB safety cap
const SEGMENT_RE = /^[A-Za-z0-9._-]+$/;
const ROOT_README_RE = /^readme(\.(md|mdx|rst|txt|adoc))?$/i;

// Known aliases & default branches avoid 301 redirects and eliminate sequential waterfalls.
const KNOWN_REPO_HINTS: Record<string, { canonical: string; branch: string }> = {
  'facebook/react': { canonical: 'react/react', branch: 'main' },
  'react/react': { canonical: 'react/react', branch: 'main' },
  'vercel/next.js': { canonical: 'vercel/next.js', branch: 'canary' },
  'lodash/lodash': { canonical: 'lodash/lodash', branch: 'main' },
};

const LOCKFILE_NAMES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'bun.lock',
  'cargo.lock',
  'poetry.lock',
  'gemfile.lock',
  'composer.lock',
  'go.sum',
  'pipfile.lock',
  'podfile.lock',
]);

const EXCLUDED_SUFFIXES = [
  '.min.js',
  '.min.css',
  // Images
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.avif',
  '.tiff',
  // Fonts
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  // Media
  '.mp4',
  '.mov',
  '.webm',
  '.mp3',
  '.wav',
  '.ogg',
  '.flac',
  // Archives
  '.zip',
  '.tar',
  '.gz',
  '.bz2',
  '.7z',
  '.rar',
  // Binaries & compiled artifacts
  '.pdf',
  '.wasm',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.class',
  '.jar',
  '.pyc',
  '.o',
  '.a',
  '.sqlite',
  '.db',
  // Sourcemaps & snapshots
  '.map',
  '.snap',
];

const CONFIG_NAME_PATTERNS = [
  /^package\.json$/i,
  /^tsconfig(\.[^/]+)?\.json$/i,
  /^\.?eslint/i,
  /^webpack/i,
  /^\.?babel/i,
  /^vite\.config\./i,
  /^next\.config\./i,
  /^rollup/i,
  /\.config\.[^.]+$/i,
];

interface GitHubRepoResponse {
  name: string;
  full_name: string;
  default_branch: string;
  stargazers_count?: number;
  description?: string | null;
  html_url?: string;
  owner?: {
    login?: string;
    avatar_url?: string;
  };
}

interface GitHubTreeItem {
  path?: string;
  type?: string;
  size?: number;
}

interface GitHubTreeResponse {
  tree?: GitHubTreeItem[];
  truncated?: boolean;
}

interface CachedEnvelope {
  savedAt: number;
  analysis: RepoAnalysis;
}

export class GitHubApiError extends Error {
  readonly kind: GitHubErrorKind;
  readonly status?: number;
  readonly resetAt?: number;

  constructor(
    kind: GitHubErrorKind,
    message: string,
    options?: { status?: number; resetAt?: number }
  ) {
    super(message);
    this.name = 'GitHubApiError';
    this.kind = kind;
    this.status = options?.status;
    this.resetAt = options?.resetAt;
  }
}

export function isAbortError(err: unknown): boolean {
  return (
    err instanceof DOMException
      ? err.name === 'AbortError'
      : err instanceof Error && err.name === 'AbortError'
  );
}

const repoCache = new Map<string, RepoAnalysis>();

function readSessionCache(cacheKey: string): RepoAnalysis | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const envelope = JSON.parse(raw) as CachedEnvelope;
    if (
      !envelope ||
      typeof envelope.savedAt !== 'number' ||
      Date.now() - envelope.savedAt > SESSION_CACHE_TTL_MS ||
      !envelope.analysis?.metadata?.fullName ||
      !envelope.analysis.metadata.ownerAvatarUrl ||
      !envelope.analysis.metadata.ownerAvatarDataUrl ||
      !Array.isArray(envelope.analysis.vastu?.roastItems)
    ) {
      window.sessionStorage.removeItem(`${SESSION_CACHE_PREFIX}${cacheKey}`);
      return null;
    }
    return envelope.analysis;
  } catch {
    return null;
  }
}

function writeSessionCache(cacheKey: string, analysis: RepoAnalysis): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify({
      savedAt: Date.now(),
      analysis,
    } satisfies CachedEnvelope);
    if (serialized.length > SESSION_CACHE_MAX_BYTES) return;
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${cacheKey}`, serialized);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearRepoCache(): void {
  repoCache.clear();
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(SESSION_CACHE_PREFIX)) keys.push(k);
    }
    for (const k of keys) window.sessionStorage.removeItem(k);
  } catch {
    // Ignore
  }
}

function isValidSegment(segment: string): boolean {
  return (
    segment.length > 0 &&
    segment !== '.' &&
    segment !== '..' &&
    SEGMENT_RE.test(segment)
  );
}

export function parseRepoInput(raw: string): { owner: string; repo: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new GitHubApiError(
      'invalid_input',
      'Enter a GitHub repository like "facebook/react" or a full github.com URL.'
    );
  }

  let candidate = trimmed;

  const looksLikeUrl =
    /^https?:\/\//i.test(candidate) || /^(www\.)?github\.com\//i.test(candidate);

  if (looksLikeUrl) {
    const withProtocol = /^https?:\/\//i.test(candidate)
      ? candidate
      : `https://${candidate}`;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(withProtocol);
    } catch {
      throw new GitHubApiError(
        'invalid_input',
        'That does not look like a valid GitHub URL. Try "owner/repo".'
      );
    }

    const host = parsedUrl.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') {
      throw new GitHubApiError(
        'invalid_input',
        'Only public github.com repositories are supported right now.'
      );
    }

    const segments = parsedUrl.pathname
      .split('/')
      .filter((seg) => seg.length > 0);

    if (segments.length < 2) {
      throw new GitHubApiError(
        'invalid_input',
        'Include both the owner and repository name (e.g., "https://github.com/facebook/react").'
      );
    }

    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');

    if (!isValidSegment(owner) || !isValidSegment(repo)) {
      throw new GitHubApiError(
        'invalid_input',
        'Repository owner or name contains unsupported characters.'
      );
    }

    return { owner, repo };
  }

  candidate = candidate.replace(/^\/+|\/+$/g, '');
  const parts = candidate.split('/').filter((seg) => seg.length > 0);

  if (
    parts.length < 2 ||
    (parts.length > 2 && parts[2] !== 'tree' && parts[2] !== 'blob')
  ) {
    throw new GitHubApiError(
      'invalid_input',
      'Use the format "owner/repo" or paste a full GitHub repository URL.'
    );
  }

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');

  if (!isValidSegment(owner) || !isValidSegment(repo)) {
    throw new GitHubApiError(
      'invalid_input',
      'Repository owner or name contains unsupported characters.'
    );
  }

  return { owner, repo };
}

function isExcludedBinary(lowerName: string): boolean {
  return EXCLUDED_SUFFIXES.some((suffix) => lowerName.endsWith(suffix));
}

function isConfigFile(path: string, name: string, depth: number): boolean {
  if (CONFIG_NAME_PATTERNS.some((pattern) => pattern.test(name))) {
    return true;
  }

  const lowerPath = path.toLowerCase();
  const isDataConfigExt =
    lowerPath.endsWith('.json') ||
    lowerPath.endsWith('.yaml') ||
    lowerPath.endsWith('.yml');

  if (!isDataConfigExt) {
    return false;
  }

  if (depth === 0) {
    return true;
  }

  return (
    lowerPath.startsWith('.github/') ||
    lowerPath.startsWith('config/') ||
    lowerPath.includes('/config/')
  );
}

function buildTreemap(
  rootName: string,
  entries: FileEntry[],
  prefix = '',
): TreemapNode {
  const root: TreemapNode = {
    name: rootName,
    children: [],
    fileCount: 0,
    path: prefix || undefined,
  };

  const dirMaps = new WeakMap<TreemapNode, Map<string, TreemapNode>>();
  dirMaps.set(root, new Map());

  const prefixSlash = prefix ? `${prefix.replace(/\/+$/, '')}/` : '';

  for (const entry of entries) {
    const relativePath =
      prefixSlash && entry.path.startsWith(prefixSlash)
        ? entry.path.slice(prefixSlash.length)
        : entry.path;
    const segments = relativePath.split('/').filter(Boolean);
    if (segments.length === 0) continue;

    let current = root;
    current.fileCount = (current.fileCount ?? 0) + 1;
    let runningPath = prefix.replace(/\/+$/, '');

    for (let i = 0; i < segments.length - 1; i += 1) {
      const segment = segments[i];
      runningPath = runningPath ? `${runningPath}/${segment}` : segment;

      let childMap = dirMaps.get(current);
      if (!childMap) {
        childMap = new Map();
        dirMaps.set(current, childMap);
      }

      let nextDir = childMap.get(segment);
      if (!nextDir) {
        nextDir = {
          name: segment,
          children: [],
          fileCount: 0,
          path: runningPath,
        };
        childMap.set(segment, nextDir);
        dirMaps.set(nextDir, new Map());
        current.children?.push(nextDir);
      }

      nextDir.fileCount = (nextDir.fileCount ?? 0) + 1;
      current = nextDir;
    }

    const leaf: TreemapNode = {
      name: entry.name,
      value: Math.max(1, entry.sizeBytes),
      path: entry.path,
      depth: entry.depth,
      zone: entry.zone,
      zoneLabel: entry.zoneLabel,
      color: entry.color,
      sizeBytes: entry.sizeBytes,
    };

    current.children?.push(leaf);
  }

  return root;
}

export function buildSubtree(
  repoName: string,
  allFiles: FileEntry[],
  folderPath: string,
  maxLeaves = MAX_TREEMAP_LEAVES,
): { tree: TreemapNode; totalInFolder: number; renderedInFolder: number } {
  const normalizedFolder = folderPath.replace(/^\/+|\/+$/g, '');
  const prefix = normalizedFolder ? `${normalizedFolder}/` : '';
  const scoped = normalizedFolder
    ? allFiles.filter((file) => file.path.startsWith(prefix))
    : allFiles;

  const sorted = [...scoped].sort(
    (a, b) => b.sizeBytes - a.sizeBytes || a.path.localeCompare(b.path),
  );
  const top = sorted.length > maxLeaves ? sorted.slice(0, maxLeaves) : sorted;
  const rootName = normalizedFolder
    ? (normalizedFolder.split('/').pop() ?? repoName)
    : repoName;

  return {
    tree: buildTreemap(rootName, top, normalizedFolder),
    totalInFolder: sorted.length,
    renderedInFolder: top.length,
  };
}

function createCombinedSignal(external?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
  didTimeout: () => boolean;
} {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (external) {
    if (external.aborted) {
      controller.abort();
    } else {
      external.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      globalThis.clearTimeout(timer);
      external?.removeEventListener('abort', onExternalAbort);
    },
  };
}

async function fetchGitHubJson<T>(
  url: string,
  options: { treatConflictAsEmpty?: boolean; signal?: AbortSignal } = {},
): Promise<T> {
  const { treatConflictAsEmpty = false, signal: externalSignal } = options;
  const { signal, cleanup, didTimeout } = createCombinedSignal(externalSignal);

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal,
    });
  } catch (err) {
    cleanup();
    if (didTimeout()) {
      throw new GitHubApiError(
        'network',
        'GitHub took too long to respond (>25s). Large monorepos can be slow — please try again.',
      );
    }
    if (isAbortError(err) || externalSignal?.aborted) {
      throw err;
    }
    throw new GitHubApiError(
      'network',
      'Could not reach GitHub. Check your internet connection and try again.'
    );
  }

  if (treatConflictAsEmpty && response.status === 409) {
    cleanup();
    throw new GitHubApiError(
      'empty_repo',
      'This repository appears to be empty with no commits or files yet.',
      { status: 409 }
    );
  }

  const rateRemaining = response.headers.get('x-ratelimit-remaining');
  if (response.status === 429 || (response.status === 403 && rateRemaining === '0')) {
    cleanup();
    const resetHeader = response.headers.get('x-ratelimit-reset');
    const resetSeconds = resetHeader ? Number(resetHeader) : NaN;
    const resetAt =
      Number.isFinite(resetSeconds) && resetSeconds > 0
        ? resetSeconds * 1000
        : undefined;
    throw new GitHubApiError(
      'rate_limit',
      'GitHub API rate limit reached (60 requests/hour without a token). Please wait for the reset window.',
      { status: response.status, resetAt }
    );
  }

  if (response.status === 403) {
    cleanup();
    throw new GitHubApiError(
      'private_or_forbidden',
      'GitHub denied access to this repository — it may be private or restricted.',
      { status: 403 }
    );
  }

  if (response.status === 404) {
    cleanup();
    throw new GitHubApiError(
      'not_found',
      'Repository not found — it may be private or the URL might be misspelled.',
      { status: 404 }
    );
  }

  if (!response.ok) {
    cleanup();
    throw new GitHubApiError(
      'network',
      `GitHub API responded with status ${response.status}. Please try again shortly.`,
      { status: response.status }
    );
  }

  try {
    return (await response.json()) as T;
  } catch (err) {
    if (didTimeout()) {
      throw new GitHubApiError(
        'network',
        'Downloading the repository file tree timed out (>25s). Please try again.',
      );
    }
    if (isAbortError(err) || externalSignal?.aborted) {
      throw err;
    }
    throw new GitHubApiError(
      'network',
      'Received an unexpected response from GitHub. Please try again.'
    );
  } finally {
    cleanup();
  }
}

export async function fetchRepoAnalysis(
  rawInput: string,
  options?: {
    bypassCache?: boolean;
    signal?: AbortSignal;
    onProgress?: (stage: AnalysisStage) => void;
  }
): Promise<RepoAnalysis> {
  const parsed = parseRepoInput(rawInput);
  const inputKey = `${parsed.owner.toLowerCase()}/${parsed.repo.toLowerCase()}`;
  const hint = KNOWN_REPO_HINTS[inputKey];
  const [owner, repo] = hint ? hint.canonical.split('/') : [parsed.owner, parsed.repo];
  const cacheKey = `${owner.toLowerCase()}/${repo.toLowerCase()}`;

  if (!options?.bypassCache) {
    const cached = repoCache.get(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }

    const sessionCached = readSessionCache(cacheKey);
    if (sessionCached) {
      repoCache.set(cacheKey, sessionCached);
      return { ...sessionCached, fromCache: true };
    }
  }

  const repoUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  let repoData: GitHubRepoResponse;
  let treeData: GitHubTreeResponse;

  options?.onProgress?.('metadata');

  if (hint) {
    // Fire both requests in parallel to eliminate the sequential waterfall.
    const guessedTreeUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(hint.branch)}?recursive=1`;
    const treePromise = fetchGitHubJson<GitHubTreeResponse>(guessedTreeUrl, {
      treatConflictAsEmpty: true,
      signal: options?.signal,
    }).catch((err) => {
      if (isAbortError(err)) throw err;
      // Fallback cleanly if default branch changed
      return null;
    });

    const metaPromise = fetchGitHubJson<GitHubRepoResponse>(repoUrl, {
      signal: options?.signal,
    }).then((res) => {
      options?.onProgress?.('tree');
      return res;
    });

    const [metaResult, guessedTreeResult] = await Promise.all([
      metaPromise,
      treePromise,
    ]);
    repoData = metaResult;

    if (
      guessedTreeResult &&
      repoData.default_branch === hint.branch
    ) {
      treeData = guessedTreeResult;
    } else {
      options?.onProgress?.('tree');
      const actualTreeUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(repoData.owner?.login ?? owner)}/${encodeURIComponent(repoData.name ?? repo)}/git/trees/${encodeURIComponent(repoData.default_branch)}?recursive=1`;
      treeData = await fetchGitHubJson<GitHubTreeResponse>(actualTreeUrl, {
        treatConflictAsEmpty: true,
        signal: options?.signal,
      });
    }
  } else {
    repoData = await fetchGitHubJson<GitHubRepoResponse>(repoUrl, {
      signal: options?.signal,
    });

    if (!repoData.default_branch) {
      throw new GitHubApiError(
        'empty_repo',
        'This repository has no default branch or committed files yet.'
      );
    }

    options?.onProgress?.('tree');
    const treeUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(repoData.owner?.login ?? owner)}/${encodeURIComponent(repoData.name ?? repo)}/git/trees/${encodeURIComponent(repoData.default_branch)}?recursive=1`;
    treeData = await fetchGitHubJson<GitHubTreeResponse>(treeUrl, {
      treatConflictAsEmpty: true,
      signal: options?.signal,
    });
  }

  options?.onProgress?.('scoring');

  const ownerLogin = repoData.owner?.login ?? owner;
  const ownerAvatarUrl = repoData.owner?.avatar_url ?? '';
  const ownerAvatarDataUrl = await fetchAvatarDataUrl(
    ownerAvatarUrl,
    ownerLogin,
    null,
    options?.signal,
  ).catch((err) => {
    if (isAbortError(err)) throw err;
    return undefined;
  });

  const metadata: RepoMetadata = {
    owner: ownerLogin,
    repo: repoData.name ?? repo,
    fullName: repoData.full_name ?? `${owner}/${repo}`,
    defaultBranch: repoData.default_branch,
    stars:
      typeof repoData.stargazers_count === 'number'
        ? repoData.stargazers_count
        : 0,
    description: repoData.description ?? null,
    htmlUrl: repoData.html_url ?? `https://github.com/${owner}/${repo}`,
    ownerAvatarUrl: ownerAvatarUrl || undefined,
    ownerAvatarDataUrl,
  };

  if (!metadata.defaultBranch) {
    throw new GitHubApiError(
      'empty_repo',
      'This repository has no default branch or committed files yet.'
    );
  }

  if (!Array.isArray(treeData.tree) || treeData.tree.length === 0) {
    throw new GitHubApiError(
      'empty_repo',
      'This repository is empty — no files were found on the default branch.'
    );
  }

  const files: FileEntry[] = [];
  const lockfiles: LockfileEntry[] = [];
  const giantConfigs: FileEntry[] = [];
  let excludedBinaryCount = 0;
  let hasReadme = false;

  for (const item of treeData.tree) {
    if (item.type !== 'blob' || typeof item.path !== 'string' || !item.path) {
      continue;
    }

    const path = item.path;
    const lastSlash = path.lastIndexOf('/');
    const name = lastSlash === -1 ? path : path.slice(lastSlash + 1);
    const lowerName = name.toLowerCase();
    const sizeBytes =
      typeof item.size === 'number' && Number.isFinite(item.size) && item.size >= 0
        ? item.size
        : 0;

    if (LOCKFILE_NAMES.has(lowerName)) {
      lockfiles.push({
        path,
        name,
        sizeBytes,
        sizeKb: sizeBytes / 1024,
      });
      continue;
    }

    if (isExcludedBinary(lowerName)) {
      excludedBinaryCount += 1;
      continue;
    }

    const depth = getFolderDepth(path);

    if (depth === 0 && ROOT_README_RE.test(name)) {
      hasReadme = true;
    }

    const zoneMeta = classifyFile(sizeBytes, depth);
    const entry: FileEntry = {
      path,
      name,
      sizeBytes,
      sizeKb: sizeBytes / 1024,
      depth,
      zone: zoneMeta.id,
      zoneLabel: zoneMeta.label,
      color: zoneMeta.color,
    };

    files.push(entry);

    if (sizeBytes > GIANT_CONFIG_BYTES && isConfigFile(path, name, depth)) {
      giantConfigs.push(entry);
    }
  }

  if (files.length === 0) {
    throw new GitHubApiError(
      'empty_repo',
      'No analyzable source files were found (only lockfiles or binary assets exist).'
    );
  }

  const vastu = analyzeVastu({
    files,
    lockfiles,
    hasReadme,
    giantConfigs,
  });

  files.sort((a, b) => b.sizeBytes - a.sizeBytes || a.path.localeCompare(b.path));
  const topFiles =
    files.length > MAX_TREEMAP_LEAVES
      ? files.slice(0, MAX_TREEMAP_LEAVES)
      : files;

  const tree = buildTreemap(metadata.repo, topFiles);

  const analysis: RepoAnalysis = {
    metadata,
    tree,
    files,
    totalFiles: files.length,
    renderedFiles: topFiles.length,
    excludedBinaryCount,
    truncated: Boolean(treeData.truncated),
    lockfiles,
    vastu,
    fromCache: false,
  };

  repoCache.set(cacheKey, analysis);
  writeSessionCache(cacheKey, analysis);
  if (inputKey !== cacheKey) {
    repoCache.set(inputKey, analysis);
    writeSessionCache(inputKey, analysis);
  }
  return analysis;
}
