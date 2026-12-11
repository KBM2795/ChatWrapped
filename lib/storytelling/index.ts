import type {
  AwardItem,
  GroupAnalytics,
  IndividualAnalytics,
  WrappedConfig,
  WrappedSlide,
} from "@/types/chat";
import { formatDurationMs, formatHourLabel } from "@/lib/analytics";
import { getDisplayName } from "@/lib/privacy";

export function buildIndividualSlides(
  analytics: IndividualAnalytics,
  awards: AwardItem[],
  displayNames: Record<string, string>,
  config: WrappedConfig,
  yearLabel: string
): WrappedSlide[] {
  const isHi = config.language === "hinglish";
  const dName = (p: string) => getDisplayName(p, displayNames);
  const slides: WrappedSlide[] = [];

  const p1 = analytics.participants[0];
  const p2 = analytics.participants[1];
  const namesSummary = analytics.participants
    .slice(0, 2)
    .map((p) => dName(p.participant))
    .join(" × ");

  // Slide 1 — Introduction
  slides.push({
    id: "ind-intro",
    index: 0,
    kind: "intro",
    kicker: `CHATWRAPPED // ${yearLabel}`,
    headline: isHi
      ? "Iss saal tumhari chats ne record tod diya."
      : "Your chats had a story this year.",
    caption: namesSummary || "Your Conversation",
    statPrimary: yearLabel,
    statSecondary: `${analytics.activeDays} active days`,
    palette: "acid-black",
    layout: "stacked-hero",
    data: { namesSummary },
  });

  // Slide 2 — Total Messages
  slides.push({
    id: "ind-total",
    index: 1,
    kind: "total-messages",
    kicker: isHi ? "TOTAL BAATCHEET" : "TOTAL MESSAGES",
    headline: isHi
      ? `Tum dono ne ${analytics.totalMessages.toLocaleString()} messages bheje.`
      : `You exchanged ${analytics.totalMessages.toLocaleString()} messages.`,
    caption: isHi
      ? `${analytics.totalWords.toLocaleString()} words aur ${analytics.longestStreakDays} din ki lagatar streak.`
      : `${analytics.totalWords.toLocaleString()} words written across a ${analytics.longestStreakDays}-day streak.`,
    statPrimary: analytics.totalMessages.toLocaleString(),
    statSecondary: `${analytics.totalWords.toLocaleString()} words`,
    palette: "holo-acid",
    layout: "holo-wave",
    data: {
      totalMessages: analytics.totalMessages,
      totalWords: analytics.totalWords,
      activeDays: analytics.activeDays,
      streak: analytics.longestStreakDays,
    },
  });

  // Slide 3 — Who Talks More?
  if (p1 && p2) {
    const leaderName = dName(p1.participant);
    slides.push({
      id: "ind-who-talks",
      index: 2,
      kind: "who-talks-more",
      kicker: isHi ? "KAUN ZYADA BOLTA HAI?" : "WHO TALKS MORE?",
      headline: isHi
        ? `${leaderName} ne chat ko carry kiya.`
        : "Someone was carrying this conversation.",
      caption: isHi
        ? `${leaderName}: ${p1.percentage}% (${p1.count.toLocaleString()}) vs ${dName(p2.participant)}: ${p2.percentage}%`
        : `${leaderName} sent ${p1.percentage}% of all messages (${p1.count.toLocaleString()}).`,
      statPrimary: `${p1.percentage}%`,
      statSecondary: leaderName,
      palette: "pink-orange",
      layout: "torn-split",
      data: {
        participants: analytics.participants.map((p) => ({
          name: dName(p.participant),
          count: p.count,
          percentage: p.percentage,
        })),
      },
    });
  }

  // Slide 4 — Reply Speed
  const measuredReplies = analytics.replies.filter((r) => r.measuredReplies > 0);
  if (measuredReplies.length >= 2) {
    const sorted = [...measuredReplies].sort((a, b) => a.medianMs - b.medianMs);
    const fastest = sorted[0];
    const second = sorted[1];
    slides.push({
      id: "ind-reply-speed",
      index: 3,
      kind: "reply-speed",
      kicker: isHi ? "REPLY KI SPEED" : "REPLY SPEED",
      headline: isHi
        ? `${dName(fastest.participant)} turbo mode mein reply karta hai.`
        : "One of you replies faster.",
      caption: isHi
        ? `Median reply: ${dName(fastest.participant)} ${formatDurationMs(fastest.medianMs)} vs ${dName(second.participant)} ${formatDurationMs(second.medianMs)}`
        : `${dName(fastest.participant)} replies in ${formatDurationMs(fastest.medianMs)} median vs ${formatDurationMs(second.medianMs)}.`,
      statPrimary: formatDurationMs(fastest.medianMs),
      statSecondary: `${fastest.withinFiveMinPct}% within 5m`,
      palette: "electric-yellow",
      layout: "dual-frame",
      data: {
        replies: sorted.map((r) => ({
          name: dName(r.participant),
          medianLabel: formatDurationMs(r.medianMs),
          medianMs: r.medianMs,
          fastestLabel: formatDurationMs(r.fastestMs),
          withinFiveMinPct: r.withinFiveMinPct,
          measuredReplies: r.measuredReplies,
        })),
        gapHours: analytics.replyGapThresholdHours,
      },
    });
  }

  // Slide 5 — Conversation Starter
  if (analytics.sessions.totalSessions > 0 && analytics.sessions.starters[0]) {
    const topStarter = analytics.sessions.starters[0];
    slides.push({
      id: "ind-starter",
      index: 4,
      kind: "conversation-starter",
      kicker: isHi ? "DOSTI KAUN NIBHA RAHA HAI?" : "CONVERSATION STARTER",
      headline: isHi
        ? `${dName(topStarter.participant)} ne ${topStarter.percentage}% baar baat shuru ki.`
        : "Someone always starts the conversation.",
      caption: isHi
        ? `Total ${analytics.sessions.totalSessions} sessions mein se ${topStarter.count} baar pehla message bheja.`
        : `${dName(topStarter.participant)} sparked ${topStarter.count} of ${analytics.sessions.totalSessions} new sessions.`,
      statPrimary: `${topStarter.percentage}%`,
      statSecondary: dName(topStarter.participant),
      palette: "acid-black",
      layout: "vertical-edge",
      data: {
        totalSessions: analytics.sessions.totalSessions,
        starters: analytics.sessions.starters.map((s) => ({
          name: dName(s.participant),
          count: s.count,
          percentage: s.percentage,
        })),
      },
    });
  }

  // Slide 6 — Double Texting
  const topDt = analytics.doubleTexting[0];
  if (topDt && topDt.doubleTextSequences > 0) {
    slides.push({
      id: "ind-double-text",
      index: 5,
      kind: "double-text",
      kicker: isHi ? "BURST MODE" : "DOUBLE TEXTING",
      headline: isHi
        ? "Ek message se mann nahi bharta?"
        : "One message was never enough.",
      caption: isHi
        ? `${dName(topDt.participant)} ne ${topDt.doubleTextSequences} baar back-to-back messages bheje (max ${topDt.longestSequence} lagatar).`
        : `${dName(topDt.participant)} dropped ${topDt.doubleTextSequences} multi-message bursts (longest: ${topDt.longestSequence} in a row).`,
      statPrimary: `${topDt.doubleTextSequences}`,
      statSecondary: `Max ${topDt.longestSequence} in a row`,
      palette: "coral-violet",
      layout: "stacked-hero",
      data: {
        items: analytics.doubleTexting.map((d) => ({
          name: dName(d.participant),
          bursts: d.doubleTextSequences,
          longest: d.longestSequence,
        })),
      },
    });
  }

  // Slide 7 — Night Owl
  if (analytics.nightOwl.totalLateNightMessages > 0 && analytics.nightOwl.leader) {
    const peakLate =
      analytics.nightOwl.mostActiveLateHour !== null
        ? formatHourLabel(analytics.nightOwl.mostActiveLateHour)
        : "2 AM";
    slides.push({
      id: "ind-night-owl",
      index: 6,
      kind: "night-owl",
      kicker: isHi ? "TUM DONO SOTE KAB HO?" : "NIGHT OWL HOURS",
      headline: isHi
        ? "Neend toh syllabus mein hi nahi thi."
        : "Sleep is apparently optional.",
      caption: isHi
        ? `12 AM–5 AM ke beech ${analytics.nightOwl.totalLateNightMessages.toLocaleString()} messages. Peak time: ${peakLate}.`
        : `${analytics.nightOwl.totalLateNightMessages.toLocaleString()} texts sent past midnight. Peak chaos at ${peakLate}.`,
      statPrimary: peakLate,
      statSecondary: `${dName(analytics.nightOwl.leader.participant)} led (${analytics.nightOwl.leader.percentage}%)`,
      palette: "acid-black",
      layout: "torn-split",
      data: {
        totalLate: analytics.nightOwl.totalLateNightMessages,
        peakHour: peakLate,
        leaderName: dName(analytics.nightOwl.leader.participant),
      },
    });
  }

  // Slide 8 — Word of the Year
  const topWord = analytics.topWords[0];
  if (topWord) {
    slides.push({
      id: "ind-word",
      index: 7,
      kind: "word-of-year",
      kicker: isHi ? "TUMHARA SIGNATURE WORD" : "WORD OF THE YEAR",
      headline: isHi
        ? `Tumhara favourite word mil gaya: "${topWord.word}".`
        : "Your chat had its own language.",
      caption: isHi
        ? `"${topWord.word}" poore chat mein ${topWord.count.toLocaleString()} baar use hua.`
        : `You used "${topWord.word}" ${topWord.count.toLocaleString()} times.`,
      statPrimary: topWord.word.toUpperCase(),
      statSecondary: `${topWord.count.toLocaleString()} times`,
      palette: "holo-acid",
      layout: "holo-wave",
      data: {
        topWords: analytics.topWords.slice(0, 6),
        topHinglish: analytics.topHinglishWords.slice(0, 5),
      },
    });
  }

  // Slide 9 — Favourite Emoji
  const topEmoji = analytics.topEmojis[0];
  if (topEmoji) {
    slides.push({
      id: "ind-emoji",
      index: 8,
      kind: "top-emoji",
      kicker: isHi ? "MOOD OF THE YEAR" : "FAVOURITE EMOJI",
      headline: isHi
        ? "Bina is emoji ke baat adhoori thi."
        : "One emoji carried the emotional load.",
      caption: isHi
        ? `${topEmoji.emoji} poore saal mein ${topEmoji.count.toLocaleString()} baar drop hua.`
        : `${topEmoji.emoji} appeared ${topEmoji.count.toLocaleString()} times across your chats.`,
      statPrimary: topEmoji.emoji,
      statSecondary: `${topEmoji.count.toLocaleString()} uses`,
      palette: "forest-cream",
      layout: "stacked-hero",
      data: {
        topEmojis: analytics.topEmojis.slice(0, 5),
      },
    });
  }

  // Slide 10 — Peak Chatting Month
  if (analytics.mostActiveMonth) {
    slides.push({
      id: "ind-peak-month",
      index: 9,
      kind: "peak-month",
      kicker: isHi ? "SABSE BUSY MAHINA" : "PEAK CHATTING MONTH",
      headline: isHi
        ? `${analytics.mostActiveMonth.label} mein toh rukne ka naam hi nahi.`
        : `${analytics.mostActiveMonth.label} was unstoppable.`,
      caption: isHi
        ? `Sirf is mahine mein ${analytics.mostActiveMonth.count.toLocaleString()} messages exchange hue.`
        : `${analytics.mostActiveMonth.count.toLocaleString()} messages exchanged in a single month.`,
      statPrimary: analytics.mostActiveMonth.label,
      statSecondary: `${analytics.mostActiveMonth.count.toLocaleString()} msgs`,
      palette: "electric-yellow",
      layout: "dual-frame",
      data: {
        monthly: analytics.monthlyActivity,
        peakMonthKey: analytics.mostActiveMonth.monthKey,
      },
    });
  }

  // Slide 11 — Your Chat Awards
  if (awards.length > 0) {
    slides.push({
      id: "ind-awards",
      index: 10,
      kind: "awards",
      kicker: isHi ? "CHAT AWARDS" : "YOUR CHAT AWARDS",
      headline: isHi
        ? "Asli honours ki baari aa gayi."
        : "Official trophies for your texting habits.",
      caption: isHi
        ? "Har statistic ek alag kahani bolta hai."
        : "Earned strictly from your real chat timestamps.",
      statPrimary: `${awards.length} AWARDS`,
      palette: "pink-orange",
      layout: "vertical-edge",
      data: { awards: awards.slice(0, 4) },
    });
  }

  // Slide 12 — Final Wrapped Card
  slides.push({
    id: "ind-summary",
    index: 11,
    kind: "summary",
    kicker: `CHATWRAPPED // ${yearLabel}`,
    headline: namesSummary || "Your Chat Wrapped",
    caption: "Built by @koshik.ai • Your Chats. Your Year. Your Device.",
    statPrimary: analytics.totalMessages.toLocaleString(),
    palette: "acid-black",
    layout: "summary-card",
    data: {
      yearLabel,
      namesSummary,
      totalMessages: analytics.totalMessages,
      totalWords: analytics.totalWords.toLocaleString(),
      activeDays: `${analytics.activeDays} days`,
      longestStreak: `${analytics.longestStreakDays} days`,
      topWord: topWord?.word ?? "—",
      topEmoji: topEmoji?.emoji ?? "💬",
      fastestReplier:
        measuredReplies.length > 0
          ? `${dName([...measuredReplies].sort((a, b) => a.medianMs - b.medianMs)[0].participant)} (${formatDurationMs([...measuredReplies].sort((a, b) => a.medianMs - b.medianMs)[0].medianMs)})`
          : "—",
      topStarter: analytics.sessions.starters[0]
        ? `${dName(analytics.sessions.starters[0].participant)} (${analytics.sessions.starters[0].percentage}%)`
        : "—",
      nightOwl: analytics.nightOwl.leader
        ? `${dName(analytics.nightOwl.leader.participant)} (${analytics.nightOwl.leader.count})`
        : analytics.mostActiveMonth?.label ?? "—",
    },
  });

  return slides.map((s, idx) => ({ ...s, index: idx }));
}

export function buildGroupSlides(
  analytics: GroupAnalytics,
  awards: AwardItem[],
  displayNames: Record<string, string>,
  config: WrappedConfig,
  yearLabel: string
): WrappedSlide[] {
  const isHi = config.language === "hinglish";
  const dName = (p: string) => getDisplayName(p, displayNames);
  const slides: WrappedSlide[] = [];

  // Slide 1 — Group Introduction
  slides.push({
    id: "grp-intro",
    index: 0,
    kind: "intro",
    kicker: `GROUP WRAPPED // ${yearLabel}`,
    headline: isHi
      ? "Iss saal tumhare group mein full hungama raha."
      : "Your group chat had quite a year.",
    caption: `${analytics.activeParticipants} active voices • ${analytics.activeDays} active days`,
    statPrimary: yearLabel,
    palette: "acid-black",
    layout: "stacked-hero",
  });

  // Slide 2 — Total Chaos
  slides.push({
    id: "grp-chaos",
    index: 1,
    kind: "total-chaos",
    kicker: isHi ? "TOTAL SHOR-SHARABA" : "TOTAL CHAOS",
    headline: isHi
      ? `${analytics.totalMessages.toLocaleString()} messages aur ${analytics.activeParticipants} log non-stop.`
      : `${analytics.totalMessages.toLocaleString()} messages across ${analytics.activeParticipants} members.`,
    caption: isHi
      ? `Rozana average ${analytics.avgMessagesPerActiveDay} messages active dino mein.`
      : `Averaging ${analytics.avgMessagesPerActiveDay} messages every active day.`,
    statPrimary: analytics.totalMessages.toLocaleString(),
    statSecondary: `${analytics.activeParticipants} active`,
    palette: "holo-acid",
    layout: "holo-wave",
  });

  // Slide 3 — The Group Leaderboard
  if (analytics.leaderboard.length > 0) {
    slides.push({
      id: "grp-leaderboard",
      index: 2,
      kind: "leaderboard",
      kicker: isHi ? "TOP 5 PLAYERS" : "THE GROUP LEADERBOARD",
      headline: isHi
        ? "Chat ke sabse bade khiladi."
        : "The top voices running the thread.",
      caption: isHi
        ? `${analytics.leaderboard.length} members mein se top 5.`
        : `Top contributors out of ${analytics.activeParticipants} active members.`,
      palette: "electric-yellow",
      layout: "dual-frame",
      data: {
        topFive: analytics.leaderboard.slice(0, 5).map((e) => ({
          rank: e.rank,
          name: dName(e.participant),
          count: e.count,
          percentage: e.percentage,
        })),
      },
    });
  }

  // Slide 4 — The Group CEO
  if (analytics.ceo) {
    slides.push({
      id: "grp-ceo",
      index: 3,
      kind: "group-ceo",
      kicker: isHi ? "GROUP KA ASLI CEO" : "THE GROUP CEO",
      headline: isHi
        ? `${dName(analytics.ceo.participant)} ke bina group band ho jaata.`
        : "Group ka asli CEO mil gaya.",
      caption: isHi
        ? `Akele ${analytics.ceo.count.toLocaleString()} messages (${analytics.ceo.percentage}%) bheje!`
        : `${dName(analytics.ceo.participant)} led the pack with ${analytics.ceo.count.toLocaleString()} messages (${analytics.ceo.percentage}%).`,
      statPrimary: dName(analytics.ceo.participant),
      statSecondary: `${analytics.ceo.percentage}% share`,
      palette: "acid-black",
      layout: "torn-split",
    });
  }

  // Slide 5 — The Silent Member
  if (analytics.silentMember && analytics.ceo && analytics.silentMember.participant !== analytics.ceo.participant) {
    slides.push({
      id: "grp-silent",
      index: 4,
      kind: "silent-member",
      kicker: isHi ? "SILENT READER" : "THE SILENT MEMBER",
      headline: isHi
        ? `${dName(analytics.silentMember.participant)} sirf vibe check karne aate hain.`
        : "Reading everything. Saying just enough.",
      caption: isHi
        ? `Active members mein sabse kam — ${analytics.silentMember.count.toLocaleString()} messages.`
        : `${dName(analytics.silentMember.participant)} stayed stealthy with ${analytics.silentMember.count.toLocaleString()} messages.`,
      statPrimary: dName(analytics.silentMember.participant),
      statSecondary: `${analytics.silentMember.count.toLocaleString()} msgs`,
      palette: "forest-cream",
      layout: "vertical-edge",
    });
  }

  // Slide 6 — The Night Owl
  if (analytics.nightOwl) {
    const peakLate =
      analytics.nightOwl.mostActiveLateHour !== null
        ? formatHourLabel(analytics.nightOwl.mostActiveLateHour)
        : "2 AM";
    slides.push({
      id: "grp-night-owl",
      index: 5,
      kind: "night-owl",
      kicker: isHi ? "RAAT KI SHIFT" : "THE NIGHT OWL",
      headline: isHi
        ? `${dName(analytics.nightOwl.participant)} sote hi nahi.`
        : "Midnight shift belongs to one legend.",
      caption: isHi
        ? `12 AM–5 AM ke beech ${analytics.nightOwl.count} messages. Peak: ${peakLate}.`
        : `${dName(analytics.nightOwl.participant)} sent ${analytics.nightOwl.count} texts between midnight and 5 AM.`,
      statPrimary: dName(analytics.nightOwl.participant),
      statSecondary: `${analytics.nightOwl.count} late texts`,
      palette: "acid-black",
      layout: "stacked-hero",
    });
  }

  // Slide 7 — The Emoji Dealer
  if (analytics.emojiDealer) {
    slides.push({
      id: "grp-emoji-dealer",
      index: 6,
      kind: "emoji-dealer",
      kicker: isHi ? "EMOJI FACTORY" : "THE EMOJI DEALER",
      headline: isHi
        ? `${dName(analytics.emojiDealer.participant)} ki dictionary sirf emojis se bani hai.`
        : "Reactions speak louder than words.",
      caption: isHi
        ? `Total ${analytics.emojiDealer.count.toLocaleString()} emojis group mein daale.`
        : `${dName(analytics.emojiDealer.participant)} dropped ${analytics.emojiDealer.count.toLocaleString()} emojis.`,
      statPrimary: dName(analytics.emojiDealer.participant),
      statSecondary: `${analytics.emojiDealer.count.toLocaleString()} emojis`,
      palette: "pink-orange",
      layout: "torn-split",
      data: { topEmojis: analytics.topEmojis.slice(0, 5) },
    });
  }

  // Slide 8 — The Essay Writer
  if (analytics.essayWriter) {
    slides.push({
      id: "grp-essay",
      index: 7,
      kind: "essay-writer",
      kicker: isHi ? "PARAGRAPH SPECIALIST" : "THE ESSAY WRITER",
      headline: isHi
        ? `${dName(analytics.essayWriter.participant)} ka har message ek mini blog hai.`
        : "Why send 3 words when 30 will do?",
      caption: isHi
        ? `Average ${analytics.essayWriter.avgWords} words har message mein.`
        : `${dName(analytics.essayWriter.participant)} averages ${analytics.essayWriter.avgWords} words per message.`,
      statPrimary: `${analytics.essayWriter.avgWords} words`,
      statSecondary: dName(analytics.essayWriter.participant),
      palette: "coral-violet",
      layout: "vertical-edge",
    });
  }

  // Slide 9 — The Busiest Day
  if (analytics.busiestDay) {
    slides.push({
      id: "grp-busiest-day",
      index: 8,
      kind: "busiest-day",
      kicker: isHi ? "GROUP MELTDOWN DAY" : "THE BUSIEST DAY",
      headline: isHi
        ? `${analytics.busiestDay.dateKey} ko group chat phat gaya tha.`
        : `${analytics.busiestDay.dateKey} broke the notification bar.`,
      caption: isHi
        ? `Ek hi din mein ${analytics.busiestDay.count.toLocaleString()} messages!`
        : `${analytics.busiestDay.count.toLocaleString()} messages fired in a single 24-hour stretch.`,
      statPrimary: analytics.busiestDay.count.toLocaleString(),
      statSecondary: analytics.busiestDay.dateKey,
      palette: "electric-yellow",
      layout: "dual-frame",
      data: { monthly: analytics.monthlyActivity },
    });
  }

  // Slide 10 — Group Vocabulary
  if (analytics.topWords.length > 0 || analytics.topEmojis.length > 0) {
    slides.push({
      id: "grp-vocab",
      index: 9,
      kind: "group-vocab",
      kicker: isHi ? "GROUP KI BHASHA" : "GROUP VOCABULARY",
      headline: isHi
        ? "Itni baatein karte kya ho? Yeh words sabse top pe the."
        : "The words and emojis that defined the squad.",
      caption: analytics.topWords[0]
        ? `Top word: "${analytics.topWords[0].word}" (${analytics.topWords[0].count}×)`
        : "Your group's signature reactions",
      statPrimary: analytics.topWords[0]?.word.toUpperCase() ?? analytics.topEmojis[0]?.emoji ?? "CHAT",
      statSecondary: analytics.topEmojis[0] ? `Top emoji ${analytics.topEmojis[0].emoji}` : undefined,
      palette: "holo-acid",
      layout: "holo-wave",
      data: {
        topWords: analytics.topWords.slice(0, 6),
        topEmojis: analytics.topEmojis.slice(0, 5),
      },
    });
  }

  // Slide 11 — Group Awards
  if (awards.length > 0) {
    slides.push({
      id: "grp-awards",
      index: 10,
      kind: "awards",
      kicker: isHi ? "SQUAD TROPHIES" : "GROUP AWARDS",
      headline: isHi
        ? "Har member ke liye ek special title."
        : "The official squad awards.",
      caption: isHi
        ? "Data jhooth nahi bolta."
        : "Calculated purely from group activity.",
      statPrimary: `${awards.length} AWARDS`,
      palette: "pink-orange",
      layout: "dual-frame",
      data: { awards: awards.slice(0, 4) },
    });
  }

  // Slide 12 — Group Summary
  slides.push({
    id: "grp-summary",
    index: 11,
    kind: "summary",
    kicker: `GROUP WRAPPED // ${yearLabel}`,
    headline: isHi ? "Squad Recap Ready Hai" : "Your Squad Recap",
    caption: "Built by @koshik.ai • Your Chats. Your Year. Your Device.",
    statPrimary: analytics.totalMessages.toLocaleString(),
    palette: "acid-black",
    layout: "summary-card",
    data: {
      yearLabel,
      totalMessages: analytics.totalMessages,
      activeParticipants: `${analytics.activeParticipants} members`,
      activeDays: `${analytics.activeDays} days`,
      ceo: analytics.ceo ? `${dName(analytics.ceo.participant)} (${analytics.ceo.percentage}%)` : "—",
      topWord: analytics.topWords[0]?.word ?? "—",
      topEmoji: analytics.topEmojis[0]?.emoji ?? "🔥",
      busiestDay: analytics.busiestDay ? `${analytics.busiestDay.dateKey} (${analytics.busiestDay.count})` : "—",
      nightOwl: analytics.nightOwl
        ? `${dName(analytics.nightOwl.participant)} (${analytics.nightOwl.count})`
        : analytics.mostActiveMonth?.label ?? "—",
    },
  });

  return slides.map((s, idx) => ({ ...s, index: idx }));
}
