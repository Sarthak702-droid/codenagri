import type {
  FileEntry,
  LockfileEntry,
  RoastItem,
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

function buildRoastItems(params: {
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
  avgPenalty: number;
  bloatedPenalty: number;
  depthPenalty: number;
  readmePenalty: number;
  lockfilePenalty: number;
  configPenalty: number;
}): RoastItem[] {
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
    avgPenalty,
    bloatedPenalty,
    depthPenalty,
    readmePenalty,
    lockfilePenalty,
    configPenalty,
  } = params;

  const items: RoastItem[] = [];

  if (maxDepth >= 5 && deepestPath) {
    const short = shortenPath(deepestPath);
    items.push({
      id: 'deep-bunker',
      category: 'Depth',
      evidenceLabel: `depth ${maxDepth} · ${short}`,
      penaltyDelta: depthPenalty > 0 ? -depthPenalty : undefined,
      targetFilePath: deepestPath,
      lines: {
        mild: `Deepest file sits at depth ${maxDepth} (${short}). Flattening a couple of wrapper folders will make onboarding noticeably smoother.`,
        medium: `Your deepest file lives at depth ${maxDepth} (${short}) — even Swiggy delivery guys refuse to climb that far into /utils.`,
        brutal: `Bhai ${maxDepth} folder andar ${short} rakha hai... chor bhi nahi dhoond paayega isko, reviewer kya ghanta debug karega? Yeh utils nahi hai, yeh patal lok hai.`,
      },
    });
  }

  if (largestFile && bloatedCount > 0) {
    const fileLabel = bloatedCount === 1 ? '1 bloated file' : `${bloatedCount} bloated files`;
    const sizeLabel = formatKb(largestFile.sizeBytes);
    items.push({
      id: 'silk-board-bloat',
      category: 'Bloat',
      evidenceLabel: `${largestFile.name} · ${sizeLabel}`,
      penaltyDelta: bloatedPenalty > 0 ? -bloatedPenalty : undefined,
      targetFilePath: largestFile.path,
      lines: {
        mild: `${largestFile.name} is ${sizeLabel} alongside ${fileLabel} (> 20 KB). Splitting out helpers would make reviews much lighter.`,
        medium: `${largestFile.name} is ${sizeLabel} and you have ${fileLabel} (> 20 KB). That's not a module, that's a Whitefield monolith waiting for a chai break.`,
        brutal: `${largestFile.name} akela ${sizeLabel} ka hai aur peeche ${fileLabel} line mein khade hain... Single Responsibility Principle dekh ke ro raha hai kone mein. Ek hi file mein poora startup daal diya kya?`,
      },
    });
  }

  if (giantLockfiles.length > 0 || totalLockfileKb >= GIANT_LOCKFILE_KB) {
    const heaviest = giantLockfiles[0];
    if (heaviest) {
      items.push({
        id: 'heavy-lockfile',
        category: 'Lockfiles',
        evidenceLabel: `${heaviest.name} · ${formatKb(heaviest.sizeBytes)}`,
        penaltyDelta: lockfilePenalty > 0 ? -lockfilePenalty : undefined,
        lines: {
          mild: `${heaviest.name} is ${formatKb(heaviest.sizeBytes)} (${totalLockfileKb.toFixed(0)} KB total). A quick dependency audit could trim install time.`,
          medium: `${heaviest.name} alone weighs ${formatKb(heaviest.sizeBytes)} (${totalLockfileKb.toFixed(0)} KB total in lockfiles) — installing deps here takes longer than crossing ORR on a rainy Friday.`,
          brutal: `${totalLockfileKb.toFixed(0)} KB ka lockfile aur sabse bhaari ${heaviest.name}... npm install chalao, ek episode dekh lo, phir bhi shayad downloading hi chal raha hoga.`,
        },
      });
    } else {
      items.push({
        id: 'heavy-lockfile',
        category: 'Lockfiles',
        evidenceLabel: `${totalLockfileKb.toFixed(0)} KB total`,
        penaltyDelta: lockfilePenalty > 0 ? -lockfilePenalty : undefined,
        lines: {
          mild: `Combined lockfiles total ${totalLockfileKb.toFixed(0)} KB. Consider pruning unused packages during your next cleanup.`,
          medium: `Your lockfiles add up to ${totalLockfileKb.toFixed(0)} KB — your node_modules probably qualifies for its own Bengaluru pin code.`,
          brutal: `${totalLockfileKb.toFixed(0)} KB ke lockfiles... npm install command kam aur ek spiritual retreat zyada lag raha hai.`,
        },
      });
    }
  }

  if (!hasReadme) {
    items.push({
      id: 'missing-readme',
      category: 'Docs',
      evidenceLabel: 'no root README',
      penaltyDelta: readmePenalty > 0 ? -readmePenalty : undefined,
      lines: {
        mild: 'No root README found yet. Adding a short setup guide and overview will immediately boost clarity and your score (+12).',
        medium: 'Zero README at the root. Peak "works on my laptop, ping the senior dev on Slack" energy — new joiners are basically doing archaeology.',
        brutal: 'Root pe README.md hi nahi hai... confidence dekho bhai ka — "code khud bolta hai." Haan bhai, chilla raha hai: help me.',
      },
    });
  }

  if (items.length < 4 && giantConfigs.length > 0) {
    const biggestConfig = [...giantConfigs].sort(
      (a, b) => b.sizeBytes - a.sizeBytes || a.path.localeCompare(b.path)
    )[0];
    items.push({
      id: 'giant-config',
      category: 'Config',
      evidenceLabel: `${biggestConfig.name} · ${formatKb(biggestConfig.sizeBytes)}`,
      penaltyDelta: configPenalty > 0 ? -configPenalty : undefined,
      targetFilePath: biggestConfig.path,
      lines: {
        mild: `${biggestConfig.name} reached ${formatKb(biggestConfig.sizeBytes)}. Breaking out shared presets could keep configuration easier to maintain.`,
        medium: `${biggestConfig.name} is ${formatKb(biggestConfig.sizeBytes)} of config — at this point it deserves its own morning standup and a Jira sprint.`,
        brutal: `${formatKb(biggestConfig.sizeBytes)} ki config file (${biggestConfig.name})... feature se zyada toh setup likha hai. Kaam kar rahe ho ya sirf webpack aur linter ko khush kar rahe ho?`,
      },
    });
  }

  if (items.length < 4 && avgSizeKb > 6) {
    items.push({
      id: 'avg-size',
      category: 'Average',
      evidenceLabel: `${avgSizeKb.toFixed(1)} KB avg`,
      penaltyDelta: avgPenalty > 0 ? -avgPenalty : undefined,
      lines: {
        mild: `Average file size is ${avgSizeKb.toFixed(1)} KB (ideal ≤ 4 KB). Extracting smaller reusable modules will keep diffs crisp.`,
        medium: `Average file size sits at ${avgSizeKb.toFixed(1)} KB. Clearly nobody here ever listened when the lead said "break it into smaller PRs, yaar."`,
        brutal: `${avgSizeKb.toFixed(1)} KB average file size... lagta hai split karne se tumhe personal dushmani hai. Har PR reviewer ke liye ek stress test hai yeh repo.`,
      },
    });
  }

  if (items.length < 2) {
    if (score >= 80) {
      items.push({
        id: 'clean-score',
        category: 'Clean',
        evidenceLabel: `score ${score}/100 · ${zoneCounts.loft} lofts`,
        lines: {
          mild: `Strong architecture score (${score}/100) with ${zoneCounts.loft} crisp Startup Loft files. Solid hygiene across the board.`,
          medium: `Vastu score ${score}/100 with ${zoneCounts.loft} Koramangala Startup Loft files. Honestly suspicious — did someone actually refactor this before 2 AM?`,
          brutal: `${score}/100? Arre yeh kya majak hai — itna saaf repo toh interview demo mein bhi nahi milta. Sach bata, raat ko kisne bacha liya?`,
        },
      });
    } else if (largestFile) {
      items.push({
        id: 'tidy-max',
        category: 'Size',
        evidenceLabel: `${largestFile.name} · ${formatKb(largestFile.sizeBytes)}`,
        targetFilePath: largestFile.path,
        lines: {
          mild: `Heaviest file (${largestFile.name}) is ${formatKb(largestFile.sizeBytes)}. Pretty balanced overall.`,
          medium: `Your heaviest file (${largestFile.name}) is ${formatKb(largestFile.sizeBytes)} — tidy enough to survive a surprise architecture review without extra filter coffee.`,
          brutal: `Biggest file (${largestFile.name}) sirf ${formatKb(largestFile.sizeBytes)}? Ya toh sach mein disciplined ho... ya abhi tak koi Friday deadline feature ship hi nahi kiya.`,
        },
      });
    }
  }

  if (items.length < 2) {
    if (largestFile && largestFile.sizeBytes <= BLOATED_BYTES) {
      items.push({
        id: 'smooth-metro',
        category: 'Hygiene',
        evidenceLabel: `max ${formatKb(largestFile.sizeBytes)}`,
        targetFilePath: largestFile.path,
        lines: {
          mild: `Every file stays lean at or under ${formatKb(largestFile.sizeBytes)}. Easy for contributors to navigate.`,
          medium: `Even your biggest file (${largestFile.name}) stays at ${formatKb(largestFile.sizeBytes)}. This repo moves smoother than Namma Metro on a Sunday morning.`,
          brutal: 'Ek bhi bloated file nahi hai... honestly suspicious lag raha hai. Git stash mein kya chhupa ke rakha hai bhai?',
        },
      });
    } else {
      items.push({
        id: 'minimal-drama',
        category: 'Hygiene',
        evidenceLabel: `depth ≤ ${maxDepth}`,
        lines: {
          mild: 'Well-structured repository layout with healthy nesting depth and low friction.',
          medium: 'Minimal drama, solid layout, and zero Silk Board jams in sight. Whoever wrote the linter rules deserves a promotion.',
          brutal: 'Zero chaos detect hua hai... fikar mat karo, ek Friday evening hotfix kaafi hai sab barbaad karne ke liye.',
        },
      });
    }
  }

  return items.slice(0, 4);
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

  const roastItems = buildRoastItems({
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
    avgPenalty,
    bloatedPenalty,
    depthPenalty,
    readmePenalty,
    lockfilePenalty,
    configPenalty,
  });

  const roasts = roastItems.map((item) => item.lines.medium);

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
    roastItems,
  };
}
