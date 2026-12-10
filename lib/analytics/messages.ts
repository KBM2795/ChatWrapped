import type {
  ChatMessage,
  DayActivity,
  HourActivity,
  IndividualAnalytics,
  MonthActivity,
  ParticipantCount,
  WeekdayActivity,
  WordEntry,
  EmojiEntry,
} from "@/types/chat";
import { extractEmojis, topEmojisFromMap } from "./emojis";
import { analyzeIndividualReplies } from "./replies";
import { analyzeDoubleTexting, analyzeSessions } from "./sessions";
import {
  countLinks,
  countRawWords,
  extractBigrams,
  isHinglishWord,
  tokenizeMeaningfulWords,
  topEntriesFromMap,
  topPhrasesFromMap,
} from "./words";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function toMonthKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  const idx = Number(m) - 1;
  return `${MONTH_NAMES[idx] ?? m} ${y}`;
}

export function computeLongestStreakDays(sortedDateKeys: string[]): number {
  if (sortedDateKeys.length === 0) return 0;
  let longest = 1;
  let current = 1;

  for (let i = 1; i < sortedDateKeys.length; i++) {
    const prev = Date.parse(sortedDateKeys[i - 1] + "T00:00:00Z");
    const curr = Date.parse(sortedDateKeys[i] + "T00:00:00Z");
    const diffDays = Math.round((curr - prev) / 86_400_000);
    if (diffDays === 1) {
      current++;
      if (current > longest) longest = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return longest;
}

export interface CoreAggregation {
  totalMessages: number;
  totalWords: number;
  totalMedia: number;
  totalLinks: number;
  firstMessageAt: number;
  lastMessageAt: number;
  activeDaysSet: Set<string>;
  dayCounts: Map<string, number>;
  weekendDayCounts: Map<string, number>;
  monthCounts: Map<string, number>;
  hourCounts: number[];
  weekdayCounts: number[];
  hourlyHeatmap: number[][];
  wordCounts: Map<string, number>;
  hinglishWordCounts: Map<string, number>;
  phraseCounts: Map<string, number>;
  emojiCounts: Map<string, number>;
  participantStats: Map<
    string,
    {
      count: number;
      words: number;
      mediaCount: number;
      linkCount: number;
      emojiCount: number;
      lateNightCount: number;
      activeDays: Set<string>;
      wordCounts: Map<string, number>;
      emojiCounts: Map<string, number>;
    }
  >;
  lateNightHours: number[];
  longestMessageWordCount: number;
  longestMessageSender: string | null;
}

export function aggregateMessages(messages: ChatMessage[]): CoreAggregation {
  const activeDaysSet = new Set<string>();
  const dayCounts = new Map<string, number>();
  const weekendDayCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();
  const hourCounts = new Array<number>(24).fill(0);
  const weekdayCounts = new Array<number>(7).fill(0);
  const hourlyHeatmap = Array.from({ length: 7 }, () =>
    new Array<number>(24).fill(0)
  );
  const lateNightHours = new Array<number>(5).fill(0);

  const wordCounts = new Map<string, number>();
  const hinglishWordCounts = new Map<string, number>();
  const phraseCounts = new Map<string, number>();
  const emojiCounts = new Map<string, number>();
  const participantStats = new Map<
    string,
    {
      count: number;
      words: number;
      mediaCount: number;
      linkCount: number;
      emojiCount: number;
      lateNightCount: number;
      activeDays: Set<string>;
      wordCounts: Map<string, number>;
      emojiCounts: Map<string, number>;
    }
  >();

  let totalMessages = 0;
  let totalWords = 0;
  let totalMedia = 0;
  let totalLinks = 0;
  let firstMessageAt = Infinity;
  let lastMessageAt = -Infinity;
  let longestMessageWordCount = 0;
  let longestMessageSender: string | null = null;

  for (const msg of messages) {
    if (msg.type === "system" || !msg.sender) continue;

    totalMessages++;
    if (msg.timestamp < firstMessageAt) firstMessageAt = msg.timestamp;
    if (msg.timestamp > lastMessageAt) lastMessageAt = msg.timestamp;

    const d = new Date(msg.timestamp);
    const hour = d.getHours();
    const weekday = d.getDay();
    const dateKey = toDateKey(msg.timestamp);
    const monthKey = toMonthKey(msg.timestamp);

    activeDaysSet.add(dateKey);
    dayCounts.set(dateKey, (dayCounts.get(dateKey) ?? 0) + 1);
    if (weekday === 0 || weekday === 6) {
      weekendDayCounts.set(dateKey, (weekendDayCounts.get(dateKey) ?? 0) + 1);
    }
    monthCounts.set(monthKey, (monthCounts.get(monthKey) ?? 0) + 1);
    hourCounts[hour]++;
    weekdayCounts[weekday]++;
    hourlyHeatmap[weekday][hour]++;

    let pStat = participantStats.get(msg.sender);
    if (!pStat) {
      pStat = {
        count: 0,
        words: 0,
        mediaCount: 0,
        linkCount: 0,
        emojiCount: 0,
        lateNightCount: 0,
        activeDays: new Set<string>(),
        wordCounts: new Map<string, number>(),
        emojiCounts: new Map<string, number>(),
      };
      participantStats.set(msg.sender, pStat);
    }

    pStat.count++;
    pStat.activeDays.add(dateKey);

    if (hour >= 0 && hour < 5) {
      lateNightHours[hour]++;
      pStat.lateNightCount++;
    }

    if (msg.type === "media") {
      totalMedia++;
      pStat.mediaCount++;
    } else if (msg.type === "text") {
      const links = countLinks(msg.content);
      if (links > 0) {
        totalLinks += links;
        pStat.linkCount += links;
      }

      const rawWordCount = countRawWords(msg.content);
      totalWords += rawWordCount;
      pStat.words += rawWordCount;
      if (rawWordCount > longestMessageWordCount) {
        longestMessageWordCount = rawWordCount;
        longestMessageSender = msg.sender;
      }

      const tokens = tokenizeMeaningfulWords(msg.content);
      for (const word of tokens) {
        wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
        pStat.wordCounts.set(word, (pStat.wordCounts.get(word) ?? 0) + 1);
        if (isHinglishWord(word)) {
          hinglishWordCounts.set(word, (hinglishWordCounts.get(word) ?? 0) + 1);
        }
      }

      const bigrams = extractBigrams(tokens);
      for (const phrase of bigrams) {
        phraseCounts.set(phrase, (phraseCounts.get(phrase) ?? 0) + 1);
      }

      const emojis = extractEmojis(msg.content);
      for (const emoji of emojis) {
        emojiCounts.set(emoji, (emojiCounts.get(emoji) ?? 0) + 1);
        pStat.emojiCounts.set(emoji, (pStat.emojiCounts.get(emoji) ?? 0) + 1);
        pStat.emojiCount++;
      }
    }
  }

  return {
    totalMessages,
    totalWords,
    totalMedia,
    totalLinks,
    firstMessageAt: firstMessageAt === Infinity ? 0 : firstMessageAt,
    lastMessageAt: lastMessageAt === -Infinity ? 0 : lastMessageAt,
    activeDaysSet,
    dayCounts,
    weekendDayCounts,
    monthCounts,
    hourCounts,
    weekdayCounts,
    hourlyHeatmap,
    wordCounts,
    hinglishWordCounts,
    phraseCounts,
    emojiCounts,
    participantStats,
    lateNightHours,
    longestMessageWordCount,
    longestMessageSender,
  };
}

export function buildCalendarSeries(agg: CoreAggregation): {
  monthlyActivity: MonthActivity[];
  hourlyActivity: HourActivity[];
  weekdayActivity: WeekdayActivity[];
  mostActiveMonth: MonthActivity | null;
  mostActiveDay: DayActivity | null;
  mostActiveWeekend: DayActivity | null;
  mostActiveHour: HourActivity | null;
  mostActiveWeekday: WeekdayActivity | null;
} {
  const monthlyActivity: MonthActivity[] = Array.from(agg.monthCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([monthKey, count]) => ({
      monthKey,
      label: formatMonthLabel(monthKey),
      count,
    }));

  const hourlyActivity: HourActivity[] = agg.hourCounts.map((count, hour) => ({
    hour,
    count,
  }));

  const weekdayActivity: WeekdayActivity[] = agg.weekdayCounts.map(
    (count, dayIndex) => ({
      dayIndex,
      label: WEEKDAY_NAMES[dayIndex],
      count,
    })
  );

  const mostActiveMonth =
    monthlyActivity.length > 0
      ? [...monthlyActivity].sort((a, b) => b.count - a.count)[0]
      : null;

  let mostActiveDay: DayActivity | null = null;
  for (const [dateKey, count] of agg.dayCounts.entries()) {
    if (!mostActiveDay || count > mostActiveDay.count) {
      mostActiveDay = { dateKey, count };
    }
  }

  let mostActiveWeekend: DayActivity | null = null;
  for (const [dateKey, count] of agg.weekendDayCounts.entries()) {
    if (!mostActiveWeekend || count > mostActiveWeekend.count) {
      mostActiveWeekend = { dateKey, count };
    }
  }

  const mostActiveHour =
    agg.totalMessages > 0
      ? [...hourlyActivity].sort((a, b) => b.count - a.count)[0]
      : null;

  const mostActiveWeekday =
    agg.totalMessages > 0
      ? [...weekdayActivity].sort((a, b) => b.count - a.count)[0]
      : null;

  return {
    monthlyActivity,
    hourlyActivity,
    weekdayActivity,
    mostActiveMonth,
    mostActiveDay,
    mostActiveWeekend,
    mostActiveHour,
    mostActiveWeekday,
  };
}

export function computeIndividualAnalytics(
  messages: ChatMessage[],
  options: {
    replyGapThresholdHours?: number;
    sessionGapThresholdHours?: number;
  } = {}
): IndividualAnalytics {
  const replyGapThresholdHours = options.replyGapThresholdHours ?? 6;
  const sessionGapThresholdHours = options.sessionGapThresholdHours ?? 6;

  const agg = aggregateMessages(messages);
  const calendar = buildCalendarSeries(agg);

  const participantsList = Array.from(agg.participantStats.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .map(([name]) => name);

  const participants: ParticipantCount[] = participantsList.map((p) => {
    const stat = agg.participantStats.get(p)!;
    const textCount = Math.max(1, stat.count - stat.mediaCount);
    return {
      participant: p,
      count: stat.count,
      percentage:
        agg.totalMessages > 0
          ? Math.round((stat.count / agg.totalMessages) * 1000) / 10
          : 0,
      words: stat.words,
      avgWords: Math.round((stat.words / textCount) * 10) / 10,
    };
  });

  const sortedDateKeys = Array.from(agg.activeDaysSet).sort();
  const longestStreakDays = computeLongestStreakDays(sortedDateKeys);

  const replyResult = analyzeIndividualReplies(
    messages,
    participantsList,
    replyGapThresholdHours
  );

  const sessionsResult = analyzeSessions(
    messages,
    participantsList,
    sessionGapThresholdHours
  );

  const doubleTexting = analyzeDoubleTexting(messages, participantsList);

  const totalLateNightMessages = agg.lateNightHours.reduce((a, b) => a + b, 0);
  let mostActiveLateHour: number | null = null;
  if (totalLateNightMessages > 0) {
    let maxVal = -1;
    agg.lateNightHours.forEach((cnt, hr) => {
      if (cnt > maxVal) {
        maxVal = cnt;
        mostActiveLateHour = hr;
      }
    });
  }

  const lateNightByParticipant = participantsList
    .map((p) => ({
      participant: p,
      count: agg.participantStats.get(p)?.lateNightCount ?? 0,
    }))
    .sort((a, b) => b.count - a.count);

  const topNight = lateNightByParticipant[0];
  const nightOwlLeader =
    topNight && topNight.count > 0 && totalLateNightMessages > 0
      ? {
          participant: topNight.participant,
          count: topNight.count,
          percentage:
            Math.round((topNight.count / totalLateNightMessages) * 1000) / 10,
        }
      : null;

  const topWordsByParticipant: Record<string, WordEntry[]> = {};
  const topEmojisByParticipant: Record<string, EmojiEntry[]> = {};
  for (const p of participantsList) {
    const stat = agg.participantStats.get(p)!;
    topWordsByParticipant[p] = topEntriesFromMap(stat.wordCounts, 10);
    topEmojisByParticipant[p] = topEmojisFromMap(stat.emojiCounts, 8);
  }

  return {
    kind: "individual",
    totalMessages: agg.totalMessages,
    totalWords: agg.totalWords,
    totalMedia: agg.totalMedia,
    totalLinks: agg.totalLinks,
    activeDays: agg.activeDaysSet.size,
    longestStreakDays,
    firstMessageAt: agg.firstMessageAt,
    lastMessageAt: agg.lastMessageAt,
    participants,
    mostActiveMonth: calendar.mostActiveMonth,
    mostActiveDay: calendar.mostActiveDay,
    mostActiveHour: calendar.mostActiveHour,
    mostActiveWeekday: calendar.mostActiveWeekday,
    mostActiveWeekend: calendar.mostActiveWeekend,
    longestMessageWordCount: agg.longestMessageWordCount,
    longestMessageSender: agg.longestMessageSender,
    replies: replyResult.replies,
    excludedLongGapsTotal: replyResult.excludedLongGapsTotal,
    replyGapThresholdHours,
    sessions: {
      totalSessions: sessionsResult.totalSessions,
      sessionGapThresholdHours,
      starters: sessionsResult.starters,
    },
    doubleTexting,
    nightOwl: {
      totalLateNightMessages,
      mostActiveLateHour,
      leader: nightOwlLeader,
      byParticipant: lateNightByParticipant,
    },
    topWords: topEntriesFromMap(agg.wordCounts, 15),
    topHinglishWords: topEntriesFromMap(agg.hinglishWordCounts, 12),
    topWordsByParticipant,
    topEmojis: topEmojisFromMap(agg.emojiCounts, 12),
    topEmojisByParticipant,
    topPhrases: topPhrasesFromMap(agg.phraseCounts, 10),
    monthlyActivity: calendar.monthlyActivity,
    hourlyActivity: calendar.hourlyActivity,
    weekdayActivity: calendar.weekdayActivity,
    hourlyHeatmap: agg.hourlyHeatmap,
    replyDistributionBuckets: replyResult.distributionBuckets,
  };
}
