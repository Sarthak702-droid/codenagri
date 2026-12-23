import type {
  CommitHighlight,
  DailyActivityPoint,
  DeveloperAnalysis,
  DeveloperKpiMetrics,
  DeveloperVastuBreakdownItem,
  GitHubUserProfile,
  LanguageWorkBucket,
  ProfileRepoSummary,
  RoastItem,
  VerdictTone,
} from '../types/repo'
import { getLanguageColor } from './languageColors'

export interface RawGitHubEvent {
  id?: string
  type?: string
  created_at?: string
  repo?: {
    name?: string
  }
  payload?: {
    size?: number
    distinct_size?: number
    commits?: Array<{
      sha?: string
      message?: string
      distinct?: boolean
    }>
  }
}

export interface BuildDeveloperAnalysisInput {
  profile: GitHubUserProfile
  repos: ProfileRepoSummary[]
  events: RawGitHubEvent[]
  deepCommits: CommitHighlight[]
  deepScanCompleted: boolean
  apiCallsUsed: number
  nowMs?: number
}

function getDeveloperVerdict(score: number): {
  verdict: string
  verdictTone: VerdictTone
} {
  if (score >= 80) {
    return { verdict: 'Vastu Compliant Dev', verdictTone: 'emerald' }
  }
  if (score >= 50) {
    return { verdict: 'Needs Feng Shui', verdictTone: 'gold' }
  }
  return { verdict: 'Chai Break Mode', verdictTone: 'crimson' }
}

function dayKey(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function shortDayLabel(isoDay: string): string {
  const d = new Date(`${isoDay}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return isoDay
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function computeStreaks(sortedDaysWithCommits: string[]): {
  longestStreak: number
  currentStreak: number
} {
  if (sortedDaysWithCommits.length === 0) {
    return { longestStreak: 0, currentStreak: 0 }
  }
  const unique = Array.from(new Set(sortedDaysWithCommits)).sort()
  let longest = 1
  let run = 1
  for (let i = 1; i < unique.length; i += 1) {
    const prev = Date.parse(`${unique[i - 1]}T00:00:00Z`)
    const curr = Date.parse(`${unique[i]}T00:00:00Z`)
    const diffDays = Math.round((curr - prev) / 86_400_000)
    if (diffDays === 1) {
      run += 1
      if (run > longest) longest = run
    } else if (diffDays > 1) {
      run = 1
    }
  }

  // Count streak ending at most recent active day if within 2 days of today
  const todayUtc = new Date()
  todayUtc.setUTCHours(0, 0, 0, 0)
  const lastDay = Date.parse(`${unique[unique.length - 1]}T00:00:00Z`)
  const gapFromToday = Math.round((todayUtc.getTime() - lastDay) / 86_400_000)
  let current = 0
  if (gapFromToday <= 2) {
    current = 1
    for (let i = unique.length - 2; i >= 0; i -= 1) {
      const prev = Date.parse(`${unique[i]}T00:00:00Z`)
      const curr = Date.parse(`${unique[i + 1]}T00:00:00Z`)
      if (Math.round((curr - prev) / 86_400_000) === 1) {
        current += 1
      } else {
        break
      }
    }
  }

  return { longestStreak: longest, currentStreak: current }
}

function buildDeveloperRoastItems(params: {
  profile: GitHubUserProfile
  kpis: DeveloperKpiMetrics
  languages: LanguageWorkBucket[]
  vastuScore: number
}): RoastItem[] {
  const { profile, kpis, languages, vastuScore } = params
  const items: RoastItem[] = []
  const topLang = languages[0]

  if (topLang && topLang.sharePct >= 55) {
    items.push({
      id: 'dev-lang-loyalty',
      category: 'Stack',
      evidenceLabel: `${topLang.language} · ${topLang.sharePct.toFixed(0)}%`,
      lines: {
        mild: `${topLang.language} makes up ${topLang.sharePct.toFixed(0)}% of your public code — strong depth and focus.`,
        medium: `${topLang.language} owns ${topLang.sharePct.toFixed(0)}% of your codebase — true loyalty. Even Bengaluru traffic isn't that committed to one lane.`,
        brutal: `${topLang.sharePct.toFixed(0)}% ${topLang.language}... bhai ne ek hi language pakdi aur zindagi nikaal di. Doosri syntax dekh ke laptop hang ho jaata hai kya?`,
      },
    })
  } else if (languages.length >= 5) {
    items.push({
      id: 'dev-polyglot',
      category: 'Stack',
      evidenceLabel: `${languages.length} languages`,
      lines: {
        mild: `Active across ${languages.length} languages led by ${kpis.topLanguage}. Great versatility across projects.`,
        medium: `Active across ${languages.length} languages led by ${kpis.topLanguage}. Proper Indiranagar full-stack energy without dropping momentum.`,
        brutal: `${languages.length} languages ek hi profile pe... ya toh tum genuine legend ho, ya har Tuesday naya tutorial shuru karke Wednesday ko chhod dete ho.`,
      },
    })
  }

  if (kpis.recentCommits >= 40) {
    items.push({
      id: 'dev-commit-streak',
      category: 'Commits',
      evidenceLabel: `${kpis.recentCommits} commits · ${kpis.longestStreak}d streak`,
      lines: {
        mild: `${kpis.recentCommits} public commits across ${kpis.activeDays} active days (${kpis.longestStreak}-day streak). Great consistency.`,
        medium: `${kpis.recentCommits} public commits across ${kpis.activeDays} active days (${kpis.longestStreak}-day peak streak). Your keyboard clearly skips weekends.`,
        brutal: `${kpis.recentCommits} commits, ${kpis.longestStreak} din ka streak... bhai GitHub ko Instagram samajh rakha hai kya? Bahar jaao, hawa khao, insaano se milo.`,
      },
    })
  } else if (kpis.recentCommits === 0) {
    items.push({
      id: 'dev-quiet-window',
      category: 'Commits',
      evidenceLabel: '0 recent public commits',
      lines: {
        mild: 'No public commits appeared in the recent event window. Private repos or deep planning phases can cause quiet public graphs.',
        medium: 'Zero public commits in the recent event window — either deep in stealth private repos or enjoying a well-earned filter coffee break.',
        brutal: 'Zero public commits... tumhara GitHub graph dekh ke lag raha hai password bhool gaye ho — ya phir "coming soon" chal raha hai pichhle 3 mahine se.',
      },
    })
  } else {
    items.push({
      id: 'dev-steady-commits',
      category: 'Commits',
      evidenceLabel: `${kpis.recentCommits} commits · ${kpis.activeDays}d`,
      lines: {
        mild: `${kpis.recentCommits} recent public commits across ${kpis.activeDays} active day${kpis.activeDays === 1 ? '' : 's'}. Solid momentum.`,
        medium: `${kpis.recentCommits} recent public commits logged across ${kpis.activeDays} active day${kpis.activeDays === 1 ? '' : 's'}. Steady rhythm beats midnight panic pushes.`,
        brutal: `${kpis.recentCommits} commits... theek hai bhai, itna toh attendance lagane ke liye hi karte hain. Consistency nahi, bas survival mode hai.`,
      },
    })
  }

  if (kpis.originalRepos > 0 && kpis.documentedReposPct < 60) {
    items.push({
      id: 'dev-docs',
      category: 'Docs',
      evidenceLabel: `${kpis.documentedReposPct}% described`,
      lines: {
        mild: `${kpis.documentedReposPct}% of original repos have descriptions. Adding short summaries helps visitors understand your work instantly.`,
        medium: `Only ${kpis.documentedReposPct}% of original repos carry descriptions — future you is about to do serious archaeology.`,
        brutal: `Sirf ${kpis.documentedReposPct}% repos pe description hai... naam rakha aur bhaag gaye. Aage waala banda sochta rahe ki ismein hai kya.`,
      },
    })
  } else if (kpis.totalStars >= 20) {
    items.push({
      id: 'dev-stars',
      category: 'Impact',
      evidenceLabel: `${kpis.totalStars.toLocaleString()} stars`,
      lines: {
        mild: `${kpis.totalStars.toLocaleString()} stars across ${kpis.originalRepos} original repos shows strong community appreciation.`,
        medium: `${kpis.totalStars.toLocaleString()} total stars across ${kpis.originalRepos} original repos — real community signal, not just localhost hype.`,
        brutal: `${kpis.totalStars.toLocaleString()} stars aa gaye toh hawa mein ud rahe ho? Issues tab kholo bhai... aadhi duniya wait kar rahi hai reply ka.`,
      },
    })
  }

  if (items.length < 4 && kpis.forkedRepos > kpis.originalRepos && kpis.forkedRepos > 3) {
    items.push({
      id: 'dev-forks',
      category: 'Repos',
      evidenceLabel: `${kpis.forkedRepos} forks vs ${kpis.originalRepos} orig`,
      lines: {
        mild: `You have ${kpis.forkedRepos} forked repositories alongside ${kpis.originalRepos} originals — active open-source curiosity.`,
        medium: `${kpis.forkedRepos} forks vs ${kpis.originalRepos} originals — heavy OSS explorer vibes. Try shipping one flagship repo from scratch next.`,
        brutal: `${kpis.forkedRepos} forks aur sirf ${kpis.originalRepos} original repos... apna code likhna hai ya sirf doosron ka maal gallery mein saja ke rakhna hai?`,
      },
    })
  }

  if (items.length < 2) {
    items.push({
      id: 'dev-overall',
      category: 'Verdict',
      evidenceLabel: `${vastuScore}/100 · @${profile.login}`,
      lines: {
        mild: `Overall Developer Vastu score is ${vastuScore}/100 across ${kpis.accountAgeYears.toFixed(1)} years on GitHub.`,
        medium: `Developer Vastu score sits at ${vastuScore}/100 for @${profile.login} — balanced stack, fresh pushes, and crisp engineering hygiene.`,
        brutal: `${vastuScore}/100 for @${profile.login}... LinkedIn pe dikhane layak hai — bas recruiter ko live commit messages mat dikha dena.`,
      },
    })
  }

  return items.slice(0, 4)
}

export function buildDeveloperAnalysis(
  input: BuildDeveloperAnalysisInput,
): DeveloperAnalysis {
  const {
    profile,
    repos,
    events,
    deepCommits,
    deepScanCompleted,
    apiCallsUsed,
  } = input
  const nowMs = input.nowMs ?? Date.now()

  const repoByFullName = new Map<string, ProfileRepoSummary>()
  for (const r of repos) {
    repoByFullName.set(r.fullName.toLowerCase(), r)
  }

  // Merge event commits + deep-scanned commits (deduped by SHA)
  const commitMap = new Map<string, CommitHighlight>()
  const eventCountByDay = new Map<string, number>()
  const commitCountByDay = new Map<string, number>()
  const commitCountByRepo = new Map<string, number>()
  const commitMessagesByRepo = new Map<string, string[]>()

  let oldestEventMs = nowMs

  for (const ev of events) {
    const createdAt = ev.created_at ?? ''
    const ts = Date.parse(createdAt)
    if (Number.isFinite(ts) && ts < oldestEventMs) {
      oldestEventMs = ts
    }
    const dk = dayKey(createdAt)
    if (dk) {
      eventCountByDay.set(dk, (eventCountByDay.get(dk) ?? 0) + 1)
    }

    if (ev.type === 'PushEvent' && ev.repo?.name) {
      const repoName = ev.repo.name
      const repoObj = repoByFullName.get(repoName.toLowerCase())
      const primaryLanguage = repoObj?.language ?? 'Other'
      const langColor = getLanguageColor(primaryLanguage)
      const pushedList = ev.payload?.commits ?? []
      const count = Math.max(
        pushedList.length,
        typeof ev.payload?.distinct_size === 'number' ? ev.payload.distinct_size : 0,
        typeof ev.payload?.size === 'number' ? ev.payload.size : 0,
      )

      if (dk && count > 0) {
        commitCountByDay.set(dk, (commitCountByDay.get(dk) ?? 0) + count)
      }
      if (count > 0) {
        commitCountByRepo.set(
          repoName.toLowerCase(),
          (commitCountByRepo.get(repoName.toLowerCase()) ?? 0) + count,
        )
      }

      for (const c of pushedList) {
        const sha = (c.sha ?? '').slice(0, 7)
        const rawMsg = (c.message ?? '').split('\n')[0].trim()
        if (!sha || !rawMsg) continue
        if (!commitMap.has(sha)) {
          commitMap.set(sha, {
            sha,
            repoFullName: repoName,
            message: rawMsg,
            date: createdAt,
            url: `https://github.com/${repoName}/commit/${c.sha}`,
            primaryLanguage,
            languageColor: langColor,
          })
          const list = commitMessagesByRepo.get(repoName.toLowerCase()) ?? []
          if (list.length < 4 && !list.includes(rawMsg)) {
            list.push(rawMsg)
            commitMessagesByRepo.set(repoName.toLowerCase(), list)
          }
        }
      }
    }
  }

  for (const dc of deepCommits) {
    const shortSha = dc.sha.slice(0, 7)
    if (!commitMap.has(shortSha)) {
      commitMap.set(shortSha, { ...dc, sha: shortSha })
      const dk = dayKey(dc.date)
      if (dk) {
        commitCountByDay.set(dk, (commitCountByDay.get(dk) ?? 0) + 1)
        eventCountByDay.set(dk, (eventCountByDay.get(dk) ?? 0) + 1)
      }
      const key = dc.repoFullName.toLowerCase()
      commitCountByRepo.set(key, (commitCountByRepo.get(key) ?? 0) + 1)
      const list = commitMessagesByRepo.get(key) ?? []
      if (list.length < 4 && !list.includes(dc.message)) {
        list.push(dc.message)
        commitMessagesByRepo.set(key, list)
      }
    }
  }

  // Enrich repos with matched recent commit info
  const enrichedRepos: ProfileRepoSummary[] = repos.map((r) => {
    const key = r.fullName.toLowerCase()
    const eventCount = commitCountByRepo.get(key) ?? 0
    const msgs = commitMessagesByRepo.get(key) ?? []
    return {
      ...r,
      recentCommitsCount: Math.max(r.recentCommitsCount, eventCount),
      recentCommitMessages:
        msgs.length > 0 ? msgs : r.recentCommitMessages,
    }
  })

  // Aggregate language buckets across original repos first (include forks only if user has no original repos)
  const originalRepos = enrichedRepos.filter((r) => !r.isFork)
  const languageSourceRepos = originalRepos.length > 0 ? originalRepos : enrichedRepos

  const langBytesMap = new Map<string, number>()
  const langReposMap = new Map<string, Set<string>>()
  const langProjectsMap = new Map<string, ProfileRepoSummary[]>()
  const langStarsMap = new Map<string, number>()
  const langForksMap = new Map<string, number>()
  const langCommitsMap = new Map<string, number>()

  for (const repo of languageSourceRepos) {
    const breakdownEntries = Object.entries(repo.languagesBytes).filter(
      ([, b]) => b > 0,
    )

    if (breakdownEntries.length > 0) {
      const totalRepoBytes = breakdownEntries.reduce((s, [, b]) => s + b, 0)
      for (const [lang, bytes] of breakdownEntries) {
        langBytesMap.set(lang, (langBytesMap.get(lang) ?? 0) + bytes)
        const share = totalRepoBytes > 0 ? bytes / totalRepoBytes : 0
        if (share >= 0.08 || lang === repo.language) {
          const set = langReposMap.get(lang) ?? new Set()
          if (!set.has(repo.fullName)) {
            set.add(repo.fullName)
            langReposMap.set(lang, set)
            const list = langProjectsMap.get(lang) ?? []
            list.push(repo)
            langProjectsMap.set(lang, list)
            langStarsMap.set(lang, (langStarsMap.get(lang) ?? 0) + repo.stargazersCount)
            langForksMap.set(lang, (langForksMap.get(lang) ?? 0) + repo.forksCount)
            langCommitsMap.set(
              lang,
              (langCommitsMap.get(lang) ?? 0) + repo.recentCommitsCount,
            )
          }
        }
      }
    } else if (repo.language && repo.language !== 'Other') {
      // Fallback estimate from GitHub repo size (KB → bytes) when /languages wasn't fetched
      const estimatedBytes = Math.max(1024, repo.sizeKb * 1024)
      const lang = repo.language
      langBytesMap.set(lang, (langBytesMap.get(lang) ?? 0) + estimatedBytes)
      const set = langReposMap.get(lang) ?? new Set()
      set.add(repo.fullName)
      langReposMap.set(lang, set)
      const list = langProjectsMap.get(lang) ?? []
      list.push(repo)
      langProjectsMap.set(lang, list)
      langStarsMap.set(lang, (langStarsMap.get(lang) ?? 0) + repo.stargazersCount)
      langForksMap.set(lang, (langForksMap.get(lang) ?? 0) + repo.forksCount)
      langCommitsMap.set(
        lang,
        (langCommitsMap.get(lang) ?? 0) + repo.recentCommitsCount,
      )
    }
  }

  const totalBytesAll = Array.from(langBytesMap.values()).reduce((a, b) => a + b, 0)

  const languages: LanguageWorkBucket[] = Array.from(langBytesMap.entries())
    .map(([lang, bytes]) => {
      const projects = (langProjectsMap.get(lang) ?? []).sort(
        (a, b) =>
          b.stargazersCount - a.stargazersCount ||
          b.recentCommitsCount - a.recentCommitsCount ||
          Date.parse(b.pushedAt) - Date.parse(a.pushedAt),
      )
      const sampleWorkBullets = projects.slice(0, 3).map((proj) => {
        const desc = proj.description?.trim()
        const commitSuffix =
          proj.recentCommitsCount > 0
            ? ` · ${proj.recentCommitsCount} recent commit${proj.recentCommitsCount === 1 ? '' : 's'}`
            : ''
        return desc
          ? `${proj.name} — ${desc.slice(0, 74)}${desc.length > 74 ? '…' : ''}${commitSuffix}`
          : `${proj.name} (${proj.stargazersCount}★)${commitSuffix}`
      })
      return {
        language: lang,
        color: getLanguageColor(lang),
        bytes,
        sharePct: totalBytesAll > 0 ? (bytes / totalBytesAll) * 100 : 0,
        repoCount: langReposMap.get(lang)?.size ?? projects.length,
        totalStars: langStarsMap.get(lang) ?? 0,
        totalForks: langForksMap.get(lang) ?? 0,
        commitCount: langCommitsMap.get(lang) ?? 0,
        projects,
        sampleWorkBullets,
      }
    })
    .sort((a, b) => b.bytes - a.bytes || b.repoCount - a.repoCount)

  // Daily activity timeline (up to last 30 active/calendar days ending today)
  const dailyActivity: DailyActivityPoint[] = []
  const today = new Date(nowMs)
  today.setUTCHours(0, 0, 0, 0)
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86_400_000)
    const key = d.toISOString().slice(0, 10)
    dailyActivity.push({
      date: key,
      label: shortDayLabel(key),
      commits: commitCountByDay.get(key) ?? 0,
      events: eventCountByDay.get(key) ?? 0,
    })
  }

  const allCommitDays = Array.from(commitCountByDay.entries())
    .filter(([, count]) => count > 0)
    .map(([day]) => day)
    .sort()

  const { longestStreak, currentStreak } = computeStreaks(allCommitDays)
  const recentCommits = Array.from(commitCountByDay.values()).reduce(
    (sum, c) => sum + c,
    0,
  )
  const activeDays = new Set([
    ...allCommitDays,
    ...Array.from(eventCountByDay.entries())
      .filter(([, c]) => c > 0)
      .map(([d]) => d),
  ]).size

  const totalStars = originalRepos.reduce((s, r) => s + r.stargazersCount, 0)
  const totalForks = originalRepos.reduce((s, r) => s + r.forksCount, 0)
  const forkedRepos = enrichedRepos.length - originalRepos.length
  const archivedRepos = originalRepos.filter((r) => r.isArchived).length
  const documentedCount = originalRepos.filter(
    (r) => Boolean(r.description && r.description.trim().length > 0),
  ).length
  const documentedReposPct =
    originalRepos.length > 0
      ? Math.round((documentedCount / originalRepos.length) * 100)
      : 0
  const avgRepoSizeKb =
    originalRepos.length > 0
      ? Math.round(
          originalRepos.reduce((s, r) => s + r.sizeKb, 0) / originalRepos.length,
        )
      : 0
  const createdMs = Date.parse(profile.createdAt)
  const accountAgeYears = Number.isFinite(createdMs)
    ? Math.max(0.1, (nowMs - createdMs) / (365.25 * 86_400_000))
    : 0
  const impactRatio =
    originalRepos.length > 0
      ? Number((totalStars / originalRepos.length).toFixed(1))
      : 0

  const kpis: DeveloperKpiMetrics = {
    totalStars,
    totalForks,
    originalRepos: originalRepos.length,
    forkedRepos,
    archivedRepos,
    totalLanguages: languages.length,
    recentCommits,
    activeDays,
    longestStreak,
    currentStreak,
    topLanguage: languages[0]?.language ?? '—',
    avgRepoSizeKb,
    accountAgeYears: Number(accountAgeYears.toFixed(1)),
    impactRatio,
    documentedReposPct,
  }

  // Deterministic Developer Vastu Score (0–100)
  const shippingPts = Math.min(
    20,
    Math.round(Math.min(12, originalRepos.length * 1.1) + Math.min(8, totalBytesAll / 250_000)),
  )
  const activityPts = Math.min(
    25,
    Math.round(
      Math.min(15, recentCommits * 0.45) +
        Math.min(6, activeDays * 0.5) +
        Math.min(4, longestStreak * 0.8),
    ),
  )
  const diversityPts = Math.min(
    20,
    Math.round(
      Math.min(12, languages.length * 2.4) +
        (languages.length >= 2 ? 4 : 0) +
        (languages[0] && languages[0].sharePct <= 85 ? 4 : languages[0] ? 2 : 0),
    ),
  )
  const profileBonus =
    (profile.bio ? 2 : 0) +
    (profile.name ? 1 : 0) +
    (profile.blog || profile.location || profile.company ? 2 : 0)
  const impactPts = Math.min(
    20,
    Math.round(
      Math.min(8, Math.log10(totalStars + 1) * 3.4) +
        Math.min(7, (documentedReposPct / 100) * 7) +
        profileBonus,
    ),
  )
  const latestPushMs = originalRepos.reduce(
    (max, r) => Math.max(max, Date.parse(r.pushedAt) || 0),
    0,
  )
  const daysSinceLastPush =
    latestPushMs > 0 ? Math.max(0, (nowMs - latestPushMs) / 86_400_000) : 999
  const freshnessBase =
    daysSinceLastPush <= 7
      ? 11
      : daysSinceLastPush <= 30
        ? 9
        : daysSinceLastPush <= 90
          ? 6
          : daysSinceLastPush <= 180
            ? 3
            : 1
  const archivedPenalty =
    originalRepos.length > 0 && archivedRepos / originalRepos.length > 0.4
      ? 2
      : 0
  const hygienePts = Math.max(
    0,
    Math.min(15, freshnessBase + (originalRepos.length > 0 ? 4 : 0) - archivedPenalty),
  )

  const breakdown: DeveloperVastuBreakdownItem[] = [
    {
      label: 'Shipping & Volume',
      points: shippingPts,
      maxPoints: 20,
      detail: `${originalRepos.length} original repos surveyed`,
    },
    {
      label: 'Commit Consistency',
      points: activityPts,
      maxPoints: 25,
      detail: `${recentCommits} commits · ${activeDays} active days`,
    },
    {
      label: 'Language Craft',
      points: diversityPts,
      maxPoints: 20,
      detail: `${languages.length} languages · top ${kpis.topLanguage}`,
    },
    {
      label: 'Impact & Docs',
      points: impactPts,
      maxPoints: 20,
      detail: `${totalStars.toLocaleString()} stars · ${documentedReposPct}% described`,
    },
    {
      label: 'Freshness & Hygiene',
      points: hygienePts,
      maxPoints: 15,
      detail:
        daysSinceLastPush < 999
          ? `Last push ${Math.round(daysSinceLastPush)}d ago`
          : 'No recent push found',
    },
  ]

  const vastuScore = Math.max(
    0,
    Math.min(100, shippingPts + activityPts + diversityPts + impactPts + hygienePts),
  )
  const { verdict, verdictTone } = getDeveloperVerdict(vastuScore)

  const commits = Array.from(commitMap.values())
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 40)

  const eventsWindowDays = Math.max(
    1,
    Math.min(90, Math.round((nowMs - oldestEventMs) / 86_400_000) || 30),
  )

  const roastItems = buildDeveloperRoastItems({ profile, kpis, languages, vastuScore })
  const insights = roastItems.map((item) => item.lines.medium)

  return {
    profile,
    repos: enrichedRepos.sort(
      (a, b) =>
        b.stargazersCount - a.stargazersCount ||
        Date.parse(b.pushedAt) - Date.parse(a.pushedAt),
    ),
    languages,
    commits,
    dailyActivity,
    kpis,
    vastuScore,
    verdict,
    verdictTone,
    breakdown,
    insights,
    roastItems,
    eventsWindowDays,
    deepScanCompleted,
    fromCache: false,
    apiCallsUsed,
    scannedAt: nowMs,
  }
}
