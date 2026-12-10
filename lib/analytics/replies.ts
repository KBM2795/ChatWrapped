import type { ChatMessage, ReplyStats } from "@/types/chat";

export interface ReplyAnalysisResult {
  replies: ReplyStats[];
  excludedLongGapsTotal: number;
  distributionBuckets: { label: string; count: number }[];
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

export function analyzeIndividualReplies(
  messages: ChatMessage[],
  participants: string[],
  gapThresholdHours = 6
): ReplyAnalysisResult {
  const thresholdMs = gapThresholdHours * 3600 * 1000;
  const replyTimesBySender = new Map<string, number[]>();
  const excludedBySender = new Map<string, number>();

  for (const p of participants) {
    replyTimesBySender.set(p, []);
    excludedBySender.set(p, 0);
  }

  const buckets = [
    { label: "< 1 min", maxMs: 60_000, count: 0 },
    { label: "1–5 min", maxMs: 5 * 60_000, count: 0 },
    { label: "5–15 min", maxMs: 15 * 60_000, count: 0 },
    { label: "15–60 min", maxMs: 60 * 60_000, count: 0 },
    { label: "1–6 hrs", maxMs: Infinity, count: 0 },
  ];

  let prevSender: string | null = null;
  let prevTimestamp = 0;
  let excludedLongGapsTotal = 0;

  for (const msg of messages) {
    if (msg.type === "system" || !msg.sender) continue;

    if (prevSender && msg.sender !== prevSender) {
      const delta = Math.max(0, msg.timestamp - prevTimestamp);
      if (delta > thresholdMs) {
        excludedLongGapsTotal++;
        excludedBySender.set(
          msg.sender,
          (excludedBySender.get(msg.sender) ?? 0) + 1
        );
      } else {
        const list = replyTimesBySender.get(msg.sender);
        if (list) {
          list.push(delta);
        } else {
          replyTimesBySender.set(msg.sender, [delta]);
        }

        for (const bucket of buckets) {
          if (delta <= bucket.maxMs) {
            bucket.count++;
            break;
          }
        }
      }
    }

    prevSender = msg.sender;
    prevTimestamp = msg.timestamp;
  }

  const replies: ReplyStats[] = participants.map((participant) => {
    const times = replyTimesBySender.get(participant) ?? [];
    const measuredReplies = times.length;
    const sum = times.reduce((acc, v) => acc + v, 0);
    const med = median(times);
    const avg = measuredReplies > 0 ? sum / measuredReplies : 0;
    const fastest = measuredReplies > 0 ? Math.min(...times) : 0;
    const withinFiveMin =
      measuredReplies > 0
        ? (times.filter((t) => t <= 5 * 60_000).length / measuredReplies) * 100
        : 0;
    const withinOneHour =
      measuredReplies > 0
        ? (times.filter((t) => t <= 60 * 60_000).length / measuredReplies) * 100
        : 0;

    return {
      participant,
      medianMs: med,
      averageMs: avg,
      fastestMs: fastest,
      measuredReplies,
      withinFiveMinPct: Math.round(withinFiveMin * 10) / 10,
      withinOneHourPct: Math.round(withinOneHour * 10) / 10,
      excludedLongGaps: excludedBySender.get(participant) ?? 0,
    };
  });

  return {
    replies,
    excludedLongGapsTotal,
    distributionBuckets: buckets.map(({ label, count }) => ({ label, count })),
  };
}
