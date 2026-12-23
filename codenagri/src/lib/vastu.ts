import type {
  FileEntry,
  LockfileEntry,
  VastuPenalty,
  VastuReport,
  VerdictTone,
  ZoneCounts,
} from '../types/repo';
import { formatKb } from './zones';

const BLOATED_BYTES = 20 * 1024;
const GIANT_LOCKFILE_KB = 100;
const SEVERE_LOCKFILE_KB = 500;

interface AnalyzeVastuInput {
  files: FileEntry[];
  lockfiles: LockfileEntry[];
  hasReadme: boolean;
  giantConfigs: FileEntry[];
}

function getVerdict(score: number): { verdict: string; verdictTone: VerdictTone } {
  if (score >= 80) {
    return { verdict: 'Vastu Compliant', verdictTone: 'emerald' };
  }
  if (score >= 50) {
    return { verdict: 'Needs Feng Shui', verdictTone: 'gold' };
  }
  return { verdict: 'Pure Silk Board Chaos', verdictTone: 'crimson' };
}

function shortenPath(path: string, maxLength = 44): string {
  if (path.length <= maxLength) return path;
  const parts = path.split('/');
  if (parts.length <= 3) return `...${path.slice(-(maxLength - 3))}`;
  const tail = parts.slice(-2).join('/');
  return `${parts[0]}/.../${tail}`;
}

function buildRoasts(params: {
  score: number;
  zoneCounts: ZoneCounts;
  avgSizeKb: number;
  bloatedCount: number;
  maxDepth: number;
  deepestPath: string | null;
  largestFile: FileEntry | null;
  hasReadme: boolean;
  totalLockfileKb: number;
  giantLockfiles: LockfileEntry[];
  giantConfigs: FileEntry[];
}): string[] {
  const {
    score,
    zoneCounts,
    avgSizeKb,
    bloatedCount,
    maxDepth,
    deepestPath,
    largestFile,
    hasReadme,
    totalLockfileKb,
    giantLockfiles,
    giantConfigs,
  } = params;

  const roasts: string[] = [];

  if (maxDepth >= 5 && deepestPath) {
    roasts.push(
      `Your deepest file lives at depth ${maxDepth} (${shortenPath(deepestPath)}) — even Swiggy delivery guys refuse to climb that far into /utils.`
    );
  }

  if (largestFile && bloatedCount > 0) {
    const fileLabel = bloatedCount === 1 ? '1 bloated file' : `${bloatedCount} bloated files`;
    roasts.push(
      `${largestFile.name} is ${formatKb(largestFile.sizeBytes)} and you have ${fileLabel} (> 20 KB). That's not a module, that's a Whitefield monolith waiting for a chai break.`
    );
  }

  if (giantLockfiles.length > 0 || totalLockfileKb >= GIANT_LOCKFILE_KB) {
    const heaviest = giantLockfiles[0];
    if (heaviest) {
      roasts.push(
        `${heaviest.name} alone weighs ${formatKb(heaviest.sizeBytes)} (${totalLockfileKb.toFixed(0)} KB total in lockfiles) — installing deps here takes longer than crossing ORR on a rainy Friday.`
      );
    } else {
      roasts.push(
        `Your lockfiles add up to ${totalLockfileKb.toFixed(0)} KB — your node_modules probably qualifies for its own Bengaluru pin code.`
      );
    }
  }

  if (!hasReadme) {
    roasts.push(
      `Zero README at the root. Peak "works on my laptop, ping the senior dev on Slack" energy — new joiners are basically doing archaeology.`
    );
  }

  if (roasts.length < 4 && giantConfigs.length > 0) {
    const biggestConfig = [...giantConfigs].sort(
      (a, b) => b.sizeBytes - a.sizeBytes || a.path.localeCompare(b.path)
    )[0];
    roasts.push(
      `${biggestConfig.name} is ${formatKb(biggestConfig.sizeBytes)} of config — at this point it deserves its own morning standup and a Jira sprint.`
    );
  }

  if (roasts.length < 4 && avgSizeKb > 6) {
    roasts.push(
      `Average file size sits at ${avgSizeKb.toFixed(1)} KB. Clearly nobody here ever listened when the lead said "break it into smaller PRs, yaar."`
    );
  }

  if (roasts.length < 2) {
    if (score >= 80) {
      roasts.push(
        `Vastu score ${score}/100 with ${zoneCounts.loft} Koramangala Startup Loft files. Honestly suspicious — did someone actually refactor this before 2 AM?`
      );
    } else if (largestFile) {
      roasts.push(
        `Your heaviest file (${largestFile.name}) is ${formatKb(largestFile.sizeBytes)} — tidy enough to survive a surprise architecture review without extra filter coffee.`
      );
    }
  }

  if (roasts.length < 2) {
    if (largestFile && largestFile.sizeBytes <= BLOATED_BYTES) {
      roasts.push(
        `Even your biggest file (${largestFile.name}) stays at ${formatKb(largestFile.sizeBytes)}. This repo moves smoother than Namma Metro on a Sunday morning.`
      );
    } else {
      roasts.push(
        `Minimal drama, solid layout, and zero Silk Board jams in sight. Whoever wrote the linter rules deserves a promotion.`
      );
    }
  }

  return roasts.slice(0, 4);
}

export function analyzeVastu(input: AnalyzeVastuInput): VastuReport {
  const { files, lockfiles, hasReadme, giantConfigs } = input;

  const zoneCounts: ZoneCounts = {
    loft: 0,
    corporate: 0,
    traffic: 0,
    bunker: 0,
  };

  let totalBytes = 0;
  let bloatedCount = 0;
  let maxDepth = 0;
  let deepestPath: string | null = null;
  let largestFile: FileEntry | null = null;

  for (const file of files) {
    zoneCounts[file.zone] += 1;
    totalBytes += file.sizeBytes;

    // Count bloated files regardless of depth so deeply nested giants still affect the score.
    if (file.sizeBytes > BLOATED_BYTES) {
      bloatedCount += 1;
    }

    if (
      deepestPath === null ||
      file.depth > maxDepth ||
      (file.depth === maxDepth && file.path.localeCompare(deepestPath) < 0)
    ) {
      maxDepth = file.depth;
      deepestPath = file.path;
    }

    if (
      largestFile === null ||
      file.sizeBytes > largestFile.sizeBytes ||
      (file.sizeBytes === largestFile.sizeBytes && file.path.localeCompare(largestFile.path) < 0)
    ) {
      largestFile = file;
    }
  }

  const avgSizeKb = files.length > 0 ? totalBytes / files.length / 1024 : 0;
  const bloatedRatio = files.length > 0 ? bloatedCount / files.length : 0;

  const totalLockfileBytes = lockfiles.reduce((sum, lf) => sum + lf.sizeBytes, 0);
  const totalLockfileKb = totalLockfileBytes / 1024;
  const giantLockfiles = lockfiles
    .filter((lf) => lf.sizeBytes >= GIANT_LOCKFILE_KB * 1024)
    .sort((a, b) => b.sizeBytes - a.sizeBytes || a.path.localeCompare(b.path));

  const penalties: VastuPenalty[] = [];

  const avgPenalty =
    avgSizeKb <= 4 ? 0 : Math.min(25, Math.round((avgSizeKb - 4) * 2.2));
  if (avgPenalty > 0) {
    penalties.push({
      label: 'Bloated Average',
      delta: -avgPenalty,
      detail: `${avgSizeKb.toFixed(1)} KB avg (ideal ≤ 4 KB)`,
    });
  }

  const bloatedPenalty = Math.min(
    28,
    Math.round(bloatedRatio * 80 + Math.min(10, bloatedCount * 0.4))
  );
  if (bloatedPenalty > 0) {
    penalties.push({
      label: 'Silk Board Files',
      delta: -bloatedPenalty,
      detail: `${bloatedCount} file${bloatedCount === 1 ? '' : 's'} > 20 KB`,
    });
  }

  const depthPenalty =
    maxDepth <= 4 ? 0 : Math.min(20, Math.round((maxDepth - 4) * 3.5));
  if (depthPenalty > 0) {
    penalties.push({
      label: 'Deep Bunkers',
      delta: -depthPenalty,
      detail: `Depth ${maxDepth} (ideal ≤ 4)`,
    });
  }

  const readmePenalty = hasReadme ? 0 : 12;
  if (readmePenalty > 0) {
    penalties.push({
      label: 'Missing README',
      delta: -readmePenalty,
      detail: 'No root README file found',
    });
  }

  const lockfilePenalty =
    totalLockfileKb >= SEVERE_LOCKFILE_KB
      ? 9
      : totalLockfileKb >= GIANT_LOCKFILE_KB
        ? 5
        : 0;
  if (lockfilePenalty > 0) {
    penalties.push({
      label: 'Heavy Lockfiles',
      delta: -lockfilePenalty,
      detail: `${totalLockfileKb.toFixed(0)} KB total across ${lockfiles.length} lockfile${lockfiles.length === 1 ? '' : 's'}`,
    });
  }

  const configPenalty = Math.min(6, giantConfigs.length * 3);
  if (configPenalty > 0) {
    penalties.push({
      label: 'Giant Configs',
      delta: -configPenalty,
      detail: `${giantConfigs.length} config file${giantConfigs.length === 1 ? '' : 's'} > 20 KB`,
    });
  }

  const totalDeduction =
    avgPenalty + bloatedPenalty + depthPenalty + readmePenalty + lockfilePenalty + configPenalty;
  const score = Math.max(0, Math.min(100, 100 - totalDeduction));
  const { verdict, verdictTone } = getVerdict(score);

  const roasts = buildRoasts({
    score,
    zoneCounts,
    avgSizeKb,
    bloatedCount,
    maxDepth,
    deepestPath,
    largestFile,
    hasReadme,
    totalLockfileKb,
    giantLockfiles,
    giantConfigs,
  });

  return {
    score,
    verdict,
    verdictTone,
    zoneCounts,
    avgSizeKb,
    bloatedCount,
    maxDepth,
    deepestPath,
    largestFile,
    hasReadme,
    totalLockfileKb,
    giantLockfiles,
    giantConfigs,
    penalties,
    roasts,
  };
}
