export type MessageType = "text" | "media" | "system" | "deleted";

export interface ChatMessage {
  id: string;
  timestamp: number;
  sender: string | null;
  content: string;
  type: MessageType;
}

export type DateOrder = "auto" | "DMY" | "MDY" | "YMD";
export type ResolvedDateOrder = "DMY" | "MDY" | "YMD";

export interface ParseQuality {
  totalLines: number;
  parsedMessages: number;
  systemMessages: number;
  unparsedLines: number;
  parseConfidence: number;
  detectedPlatform: "android" | "ios" | "mixed" | "unknown";
  detectedDateOrder: ResolvedDateOrder;
  isDateAmbiguous: boolean;
  sampleRawDates: string[];
}

export interface ParsedChatResult {
  messages: ChatMessage[];
  participants: string[];
  availableYears: number[];
  dateRange: { start: number; end: number } | null;
  suggestedType: "individual" | "group";
  quality: ParseQuality;
  zipInfo?: {
    selectedFileName: string;
    allTextFiles: string[];
  };
}

export type WrappedLanguage = "en" | "hinglish";
export type ConversationType = "individual" | "group";
export type DateScope = "year" | "all" | "custom";

export interface WrappedConfig {
  conversationType: ConversationType;
  selfParticipant: string | null;
  dateScope: DateScope;
  selectedYear: number | null;
  customStartDate?: string;
  customEndDate?: string;
  aliases: Record<string, string>;
  hideIdentity: boolean;
  excludedParticipants: string[];
  language: WrappedLanguage;
  replyGapThresholdHours: number;
  sessionGapThresholdHours: number;
  dateOrder: DateOrder;
}

export interface ParticipantCount {
  participant: string;
  count: number;
  percentage: number;
  words: number;
  avgWords: number;
}

export interface ReplyStats {
  participant: string;
  medianMs: number;
  averageMs: number;
  fastestMs: number;
  measuredReplies: number;
  withinFiveMinPct: number;
  withinOneHourPct: number;
  excludedLongGaps: number;
}

export interface DoubleTextStats {
  participant: string;
  totalSequences: number;
  doubleTextSequences: number;
  longestSequence: number;
}

export interface WordEntry {
  word: string;
  count: number;
}

export interface EmojiEntry {
  emoji: string;
  count: number;
}

export interface PhraseEntry {
  phrase: string;
  count: number;
}

export interface MonthActivity {
  monthKey: string; // YYYY-MM
  label: string;
  count: number;
}

export interface HourActivity {
  hour: number; // 0..23
  count: number;
}

export interface WeekdayActivity {
  dayIndex: number; // 0 (Sun) .. 6 (Sat)
  label: string;
  count: number;
}

export interface DayActivity {
  dateKey: string; // YYYY-MM-DD
  count: number;
}

export interface IndividualAnalytics {
  kind: "individual";
  totalMessages: number;
  totalWords: number;
  totalMedia: number;
  totalLinks: number;
  activeDays: number;
  longestStreakDays: number;
  firstMessageAt: number;
  lastMessageAt: number;
  participants: ParticipantCount[];
  mostActiveMonth: MonthActivity | null;
  mostActiveDay: DayActivity | null;
  mostActiveHour: HourActivity | null;
  mostActiveWeekday: WeekdayActivity | null;
  mostActiveWeekend: DayActivity | null;
  longestMessageWordCount: number;
  longestMessageSender: string | null;
  replies: ReplyStats[];
  excludedLongGapsTotal: number;
  replyGapThresholdHours: number;
  sessions: {
    totalSessions: number;
    sessionGapThresholdHours: number;
    starters: { participant: string; count: number; percentage: number }[];
  };
  doubleTexting: DoubleTextStats[];
  nightOwl: {
    totalLateNightMessages: number;
    mostActiveLateHour: number | null;
    leader: { participant: string; count: number; percentage: number } | null;
    byParticipant: { participant: string; count: number }[];
  };
  topWords: WordEntry[];
  topHinglishWords: WordEntry[];
  topWordsByParticipant: Record<string, WordEntry[]>;
  topEmojis: EmojiEntry[];
  topEmojisByParticipant: Record<string, EmojiEntry[]>;
  topPhrases: PhraseEntry[];
  monthlyActivity: MonthActivity[];
  hourlyActivity: HourActivity[];
  weekdayActivity: WeekdayActivity[];
  hourlyHeatmap: number[][]; // 7 days x 24 hours
  replyDistributionBuckets: { label: string; count: number }[];
}

export interface GroupLeaderboardEntry {
  rank: number;
  participant: string;
  count: number;
  percentage: number;
  words: number;
  avgWords: number;
  activeDays: number;
  emojiCount: number;
  mediaCount: number;
  linkCount: number;
  lateNightCount: number;
  doubleTextSequences: number;
  sessionStarts: number;
}

export interface GroupAnalytics {
  kind: "group";
  totalMessages: number;
  totalWords: number;
  totalMedia: number;
  totalLinks: number;
  activeParticipants: number;
  activeDays: number;
  avgMessagesPerActiveDay: number;
  firstMessageAt: number;
  lastMessageAt: number;
  mostActiveMonth: MonthActivity | null;
  busiestDay: DayActivity | null;
  mostActiveHour: HourActivity | null;
  mostActiveWeekday: WeekdayActivity | null;
  leaderboard: GroupLeaderboardEntry[];
  topConsistent: { participant: string; activeDays: number }[];
  ceo: GroupLeaderboardEntry | null;
  silentMember: GroupLeaderboardEntry | null;
  nightOwl: { participant: string; count: number; mostActiveLateHour: number | null } | null;
  emojiDealer: { participant: string; count: number } | null;
  essayWriter: { participant: string; avgWords: number } | null;
  topWords: WordEntry[];
  topHinglishWords: WordEntry[];
  topEmojis: EmojiEntry[];
  topPhrases: PhraseEntry[];
  monthlyActivity: MonthActivity[];
  hourlyActivity: HourActivity[];
  weekdayActivity: WeekdayActivity[];
  hourlyHeatmap: number[][]; // 7 x 24
  sessionGapStats: {
    totalSessions: number;
    medianGapMinutes: number | null;
  };
}

export type ChatAnalytics = IndividualAnalytics | GroupAnalytics;

export interface AwardItem {
  id: string;
  title: string;
  subtitle: string;
  winner: string;
  statLabel: string;
  icon: string;
  isTie?: boolean;
}

export interface WrappedSlide {
  id: string;
  index: number;
  kind: string;
  kicker: string;
  headline: string;
  caption: string;
  statPrimary?: string;
  statSecondary?: string;
  palette: "acid-black" | "holo-acid" | "pink-orange" | "electric-yellow" | "forest-cream" | "coral-violet";
  layout: "stacked-hero" | "holo-wave" | "torn-split" | "vertical-edge" | "dual-frame" | "summary-card";
  data?: Record<string, unknown>;
}

export interface WrappedResult {
  config: WrappedConfig;
  analytics: ChatAnalytics;
  awards: AwardItem[];
  slides: WrappedSlide[];
  actualDateRange: { start: number; end: number };
  yearLabel: string;
  isPartialYear: boolean;
  displayNames: Record<string, string>;
}
