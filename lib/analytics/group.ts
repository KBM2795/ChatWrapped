import type {
  ChatMessage,
  GroupAnalytics,
  GroupLeaderboardEntry,
} from "@/types/chat";
import { topEmojisFromMap } from "./emojis";
import { aggregateMessages, buildCalendarSeries } from "./messages";
import { analyzeDoubleTexting, analyzeSessions } from "./sessions";
import { topEntriesFromMap, topPhrasesFromMap } from "./words";

export function computeGroupAnalytics(
  messages: ChatMessage[],
  options: {
    sessionGapThresholdHours?: number;
  } = {}
): GroupAnalytics {
  const sessionGapThresholdHours = options.sessionGapThresholdHours ?? 6;
  const agg = aggregateMessages(messages);
  const calendar = buildCalendarSeries(agg);

  const sortedParticipants = Array.from(agg.participantStats.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .map(([name]) => name);

  const sessionsResult = analyzeSessions(
    messages,
    sortedParticipants,
    sessionGapThresholdHours
  );
  const doubleTexting = analyzeDoubleTexting(messages, sortedParticipants);
  const dtMap = new Map(
    doubleTexting.map((d) => [d.participant, d.doubleTextSequences])
  );

  const leaderboard: GroupLeaderboardEntry[] = sortedParticipants.map(
    (participant, idx) => {
      const stat = agg.participantStats.get(participant)!;
      const textCount = Math.max(1, stat.count - stat.mediaCount);
      return {
        rank: idx + 1,
        participant,
        count: stat.count,
        percentage:
          agg.totalMessages > 0
            ? Math.round((stat.count / agg.totalMessages) * 1000) / 10
            : 0,
        words: stat.words,
        avgWords: Math.round((stat.words / textCount) * 10) / 10,
        activeDays: stat.activeDays.size,
        emojiCount: stat.emojiCount,
        mediaCount: stat.mediaCount,
        linkCount: stat.linkCount,
        lateNightCount: stat.lateNightCount,
        doubleTextSequences: dtMap.get(participant) ?? 0,
        sessionStarts: sessionsResult.starterCountsMap.get(participant) ?? 0,
      };
    }
  );

  const minEligibleCount = Math.max(
    3,
    Math.floor(agg.totalMessages * 0.01)
  );
  const eligible = leaderboard.filter((e) => e.count >= minEligibleCount);
  const pool = eligible.length >= 2 ? eligible : leaderboard;

  const ceo = leaderboard[0] ?? null;
  const silentMember =
    pool.length >= 2 ? pool[pool.length - 1] : null;

  const nightSorted = [...leaderboard]
    .filter((e) => e.lateNightCount >= 3)
    .sort((a, b) => b.lateNightCount - a.lateNightCount);
  let mostActiveLateHour: number | null = null;
  if (agg.lateNightHours.some((c) => c > 0)) {
    let maxVal = -1;
    agg.lateNightHours.forEach((c, hr) => {
      if (c > maxVal) {
        maxVal = c;
        mostActiveLateHour = hr;
      }
    });
  }
  const nightOwl = nightSorted[0]
    ? {
        participant: nightSorted[0].participant,
        count: nightSorted[0].lateNightCount,
        mostActiveLateHour,
      }
    : null;

  const emojiSorted = [...leaderboard]
    .filter((e) => e.emojiCount >= 3)
    .sort((a, b) => b.emojiCount - a.emojiCount);
  const emojiDealer = emojiSorted[0]
    ? { participant: emojiSorted[0].participant, count: emojiSorted[0].emojiCount }
    : null;

  const essaySorted = [...leaderboard]
    .filter((e) => e.count - e.mediaCount >= 5 && e.words > 0)
    .sort((a, b) => b.avgWords - a.avgWords);
  const essayWriter = essaySorted[0]
    ? { participant: essaySorted[0].participant, avgWords: essaySorted[0].avgWords }
    : null;

  const topConsistent = [...leaderboard]
    .sort((a, b) => b.activeDays - a.activeDays)
    .slice(0, 5)
    .map((e) => ({ participant: e.participant, activeDays: e.activeDays }));

  const activeDays = agg.activeDaysSet.size;
  const avgMessagesPerActiveDay =
    activeDays > 0 ? Math.round((agg.totalMessages / activeDays) * 10) / 10 : 0;

  return {
    kind: "group",
    totalMessages: agg.totalMessages,
    totalWords: agg.totalWords,
    totalMedia: agg.totalMedia,
    totalLinks: agg.totalLinks,
    activeParticipants: leaderboard.length,
    activeDays,
    avgMessagesPerActiveDay,
    firstMessageAt: agg.firstMessageAt,
    lastMessageAt: agg.lastMessageAt,
    mostActiveMonth: calendar.mostActiveMonth,
    busiestDay: calendar.mostActiveDay,
    mostActiveHour: calendar.mostActiveHour,
    mostActiveWeekday: calendar.mostActiveWeekday,
    leaderboard,
    topConsistent,
    ceo,
    silentMember,
    nightOwl,
    emojiDealer,
    essayWriter,
    topWords: topEntriesFromMap(agg.wordCounts, 15),
    topHinglishWords: topEntriesFromMap(agg.hinglishWordCounts, 12),
    topEmojis: topEmojisFromMap(agg.emojiCounts, 12),
    topPhrases: topPhrasesFromMap(agg.phraseCounts, 10),
    monthlyActivity: calendar.monthlyActivity,
    hourlyActivity: calendar.hourlyActivity,
    weekdayActivity: calendar.weekdayActivity,
    hourlyHeatmap: agg.hourlyHeatmap,
    sessionGapStats: {
      totalSessions: sessionsResult.totalSessions,
      medianGapMinutes: sessionsResult.medianGapMinutes,
    },
  };
}
