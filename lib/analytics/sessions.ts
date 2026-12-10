import type { ChatMessage, DoubleTextStats } from "@/types/chat";

export interface SessionAnalysisResult {
  totalSessions: number;
  sessionGapThresholdHours: number;
  starters: { participant: string; count: number; percentage: number }[];
  starterCountsMap: Map<string, number>;
  medianGapMinutes: number | null;
}

export function analyzeSessions(
  messages: ChatMessage[],
  participants: string[],
  sessionGapThresholdHours = 6
): SessionAnalysisResult {
  const thresholdMs = sessionGapThresholdHours * 3600 * 1000;
  const starterCountsMap = new Map<string, number>();
  for (const p of participants) {
    starterCountsMap.set(p, 0);
  }

  let totalSessions = 0;
  let lastTimestamp: number | null = null;
  const sessionGapsMinutes: number[] = [];

  for (const msg of messages) {
    if (msg.type === "system" || !msg.sender) continue;

    if (lastTimestamp === null || msg.timestamp - lastTimestamp >= thresholdMs) {
      totalSessions++;
      starterCountsMap.set(
        msg.sender,
        (starterCountsMap.get(msg.sender) ?? 0) + 1
      );
      if (lastTimestamp !== null) {
        sessionGapsMinutes.push((msg.timestamp - lastTimestamp) / 60_000);
      }
    }

    lastTimestamp = msg.timestamp;
  }

  const starters = participants
    .map((participant) => {
      const count = starterCountsMap.get(participant) ?? 0;
      const percentage =
        totalSessions > 0 ? Math.round((count / totalSessions) * 1000) / 10 : 0;
      return { participant, count, percentage };
    })
    .sort((a, b) => b.count - a.count);

  let medianGapMinutes: number | null = null;
  if (sessionGapsMinutes.length > 0) {
    const sorted = [...sessionGapsMinutes].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianGapMinutes =
      sorted.length % 2 === 0
        ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
        : Math.round(sorted[mid]);
  }

  return {
    totalSessions,
    sessionGapThresholdHours,
    starters,
    starterCountsMap,
    medianGapMinutes,
  };
}

export function analyzeDoubleTexting(
  messages: ChatMessage[],
  participants: string[]
): DoubleTextStats[] {
  const statsMap = new Map<
    string,
    { totalSequences: number; doubleTextSequences: number; longestSequence: number }
  >();

  for (const p of participants) {
    statsMap.set(p, {
      totalSequences: 0,
      doubleTextSequences: 0,
      longestSequence: 0,
    });
  }

  let currentSender: string | null = null;
  let currentLength = 0;

  const commitSequence = () => {
    if (!currentSender || currentLength === 0) return;
    const entry = statsMap.get(currentSender) ?? {
      totalSequences: 0,
      doubleTextSequences: 0,
      longestSequence: 0,
    };
    entry.totalSequences++;
    if (currentLength >= 2) entry.doubleTextSequences++;
    if (currentLength > entry.longestSequence) entry.longestSequence = currentLength;
    statsMap.set(currentSender, entry);
  };

  for (const msg of messages) {
    if (msg.type === "system" || !msg.sender) continue;
    if (msg.sender === currentSender) {
      currentLength++;
    } else {
      commitSequence();
      currentSender = msg.sender;
      currentLength = 1;
    }
  }
  commitSequence();

  return participants
    .map((participant) => {
      const s = statsMap.get(participant)!;
      return {
        participant,
        ...s,
      };
    })
    .sort((a, b) => b.doubleTextSequences - a.doubleTextSequences);
}
