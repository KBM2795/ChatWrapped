import type {
  AwardItem,
  GroupAnalytics,
  GroupLeaderboardEntry,
  IndividualAnalytics,
  WrappedLanguage,
} from "@/types/chat";
import { formatDurationMs } from "@/lib/analytics";
import { getDisplayName } from "@/lib/privacy";

function resolveWinnerWithTies<T>(
  items: T[],
  getScore: (item: T) => number,
  getName: (item: T) => string,
  mode: "max" | "min" = "max"
): { winnerNames: string[]; score: number; isTie: boolean } | null {
  if (items.length === 0) return null;
  let best = mode === "max" ? -Infinity : Infinity;
  for (const item of items) {
    const s = getScore(item);
    if (mode === "max" ? s > best : s < best) best = s;
  }
  const tied = items.filter((item) => getScore(item) === best);
  return {
    winnerNames: tied.map(getName),
    score: best,
    isTie: tied.length > 1,
  };
}

export function generateIndividualAwards(
  analytics: IndividualAnalytics,
  displayNames: Record<string, string>,
  language: WrappedLanguage
): AwardItem[] {
  const awards: AwardItem[] = [];
  const dName = (p: string) => getDisplayName(p, displayNames);

  // 1. The Fast Replier
  const eligibleReplies = analytics.replies.filter((r) => r.measuredReplies >= 3);
  if (eligibleReplies.length > 0) {
    const fast = resolveWinnerWithTies(
      eligibleReplies,
      (r) => r.medianMs,
      (r) => dName(r.participant),
      "min"
    );
    if (fast) {
      awards.push({
        id: "fast-replier",
        title: language === "hinglish" ? "Turbo Replier" : "The Fast Replier",
        subtitle:
          language === "hinglish"
            ? "Seen hote hi reply ready rehta hai"
            : "Lowest median response time in active threads",
        winner: fast.winnerNames.join(" & "),
        statLabel: `${formatDurationMs(fast.score)} median`,
        icon: "zap",
        isTie: fast.isTie,
      });
    }
  }

  // 2. The Conversation Starter
  const starterPool = analytics.sessions.starters.filter((s) => s.count >= 2);
  if (starterPool.length > 0) {
    const starter = resolveWinnerWithTies(
      starterPool,
      (s) => s.count,
      (s) => dName(s.participant),
      "max"
    );
    if (starter) {
      awards.push({
        id: "convo-starter",
        title:
          language === "hinglish"
            ? "Baat Shuru Karne Wala"
            : "The Conversation Starter",
        subtitle:
          language === "hinglish"
            ? "Sabse zyada baar silence todta hai"
            : "Initiates the most new conversation sessions",
        winner: starter.winnerNames.join(" & "),
        statLabel: `${starter.score} sessions started`,
        icon: "sparkles",
        isTie: starter.isTie,
      });
    }
  }

  // 3. The Double Texter
  const dtPool = analytics.doubleTexting.filter((d) => d.doubleTextSequences >= 2);
  if (dtPool.length > 0) {
    const dt = resolveWinnerWithTies(
      dtPool,
      (d) => d.doubleTextSequences,
      (d) => dName(d.participant),
      "max"
    );
    if (dt) {
      awards.push({
        id: "double-texter",
        title:
          language === "hinglish"
            ? "Ek Message Se Kya Hota Hai"
            : "The Double Texter",
        subtitle:
          language === "hinglish"
            ? "Ek saath line laga ke messages bhejte hain"
            : "Sends the most back-to-back message bursts",
        winner: dt.winnerNames.join(" & "),
        statLabel: `${dt.score} bursts`,
        icon: "layers",
        isTie: dt.isTie,
      });
    }
  }

  // 4. The Night Owl
  const nightPool = analytics.nightOwl.byParticipant.filter((n) => n.count >= 3);
  if (nightPool.length > 0) {
    const owl = resolveWinnerWithTies(
      nightPool,
      (n) => n.count,
      (n) => dName(n.participant),
      "max"
    );
    if (owl) {
      awards.push({
        id: "night-owl",
        title: language === "hinglish" ? "Raat Ka Ullo" : "The Night Owl",
        subtitle:
          language === "hinglish"
            ? "12 AM se 5 AM tak full active mode"
            : "Most messages sent between midnight & 5 AM",
        winner: owl.winnerNames.join(" & "),
        statLabel: `${owl.score} late-night texts`,
        icon: "moon",
        isTie: owl.isTie,
      });
    }
  }

  // 5. The Essay Writer
  const essayPool = analytics.participants.filter((p) => p.count >= 5 && p.words > 0);
  if (essayPool.length > 0) {
    const essay = resolveWinnerWithTies(
      essayPool,
      (p) => p.avgWords,
      (p) => dName(p.participant),
      "max"
    );
    if (essay) {
      awards.push({
        id: "essay-writer",
        title: language === "hinglish" ? "Paragraph King" : "The Essay Writer",
        subtitle:
          language === "hinglish"
            ? "Chhoti baat bhi detail mein likhte hain"
            : "Highest average words per text message",
        winner: essay.winnerNames.join(" & "),
        statLabel: `${essay.score} words/msg`,
        icon: "scroll",
        isTie: essay.isTie,
      });
    }
  }

  return awards;
}

export function generateGroupAwards(
  analytics: GroupAnalytics,
  displayNames: Record<string, string>,
  language: WrappedLanguage
): AwardItem[] {
  const awards: AwardItem[] = [];
  const dName = (p: string) => getDisplayName(p, displayNames);
  const lb = analytics.leaderboard;

  if (lb.length === 0) return awards;

  // 1. The Group CEO
  const ceoRes = resolveWinnerWithTies(
    lb,
    (e) => e.count,
    (e) => dName(e.participant),
    "max"
  );
  if (ceoRes && ceoRes.score >= 3) {
    awards.push({
      id: "group-ceo",
      title: language === "hinglish" ? "Group Ka Asli CEO" : "The Group CEO",
      subtitle:
        language === "hinglish"
          ? "Poore group ka traffic yahi chalata hai"
          : "Highest total message count in the group",
      winner: ceoRes.winnerNames.join(" & "),
      statLabel: `${ceoRes.score.toLocaleString()} msgs`,
      icon: "crown",
      isTie: ceoRes.isTie,
    });
  }

  // 2. The Silent Member (minimum activity threshold)
  const minThreshold = Math.max(3, Math.floor(analytics.totalMessages * 0.01));
  const silentPool = lb.filter((e) => e.count >= minThreshold);
  if (silentPool.length >= 2) {
    const silent = resolveWinnerWithTies(
      silentPool,
      (e) => e.count,
      (e) => dName(e.participant),
      "min"
    );
    if (silent && (!ceoRes || silent.score < ceoRes.score)) {
      awards.push({
        id: "silent-member",
        title: language === "hinglish" ? "Silent Spectator" : "The Silent Member",
        subtitle:
          language === "hinglish"
            ? "Sab padhta hai, par kam bolta hai"
            : "Lowest message count among active members",
        winner: silent.winnerNames.join(" & "),
        statLabel: `${silent.score.toLocaleString()} msgs`,
        icon: "eye",
        isTie: silent.isTie,
      });
    }
  }

  // 3. The Night Owl
  const nightPool = lb.filter((e) => e.lateNightCount >= 3);
  if (nightPool.length > 0) {
    const owl = resolveWinnerWithTies(
      nightPool,
      (e) => e.lateNightCount,
      (e) => dName(e.participant),
      "max"
    );
    if (owl) {
      awards.push({
        id: "group-night-owl",
        title: language === "hinglish" ? "Raat Ka Chowkidar" : "The Night Owl",
        subtitle:
          language === "hinglish"
            ? "12 AM–5 AM shift inke naam"
            : "Most midnight-to-5 AM messages",
        winner: owl.winnerNames.join(" & "),
        statLabel: `${owl.score} late texts`,
        icon: "moon",
        isTie: owl.isTie,
      });
    }
  }

  // 4. The Conversation Starter
  const starterPool = lb.filter((e) => e.sessionStarts >= 2);
  if (starterPool.length > 0) {
    const starter = resolveWinnerWithTies(
      starterPool,
      (e) => e.sessionStarts,
      (e) => dName(e.participant),
      "max"
    );
    if (starter) {
      awards.push({
        id: "group-starter",
        title:
          language === "hinglish"
            ? "Dead Chat Reviver"
            : "The Conversation Starter",
        subtitle:
          language === "hinglish"
            ? "Sannate mein pehla message inka hi hota hai"
            : "Most new group sessions initiated",
        winner: starter.winnerNames.join(" & "),
        statLabel: `${starter.score} starts`,
        icon: "sparkles",
        isTie: starter.isTie,
      });
    }
  }

  // 5. The Emoji Dealer
  const emojiPool = lb.filter((e) => e.emojiCount >= 5);
  if (emojiPool.length > 0) {
    const emoji = resolveWinnerWithTies(
      emojiPool,
      (e) => e.emojiCount,
      (e) => dName(e.participant),
      "max"
    );
    if (emoji) {
      awards.push({
        id: "emoji-dealer",
        title: language === "hinglish" ? "Emoji Ka Thekedaar" : "The Emoji Dealer",
        subtitle:
          language === "hinglish"
            ? "Bina reaction ke ek line nahi likhte"
            : "Most emojis dropped in the chat",
        winner: emoji.winnerNames.join(" & "),
        statLabel: `${emoji.score.toLocaleString()} emojis`,
        icon: "smile",
        isTie: emoji.isTie,
      });
    }
  }

  // 6. The Essay Writer
  const essayPool = lb.filter((e) => e.count - e.mediaCount >= 5 && e.words > 0);
  if (essayPool.length > 0) {
    const essay = resolveWinnerWithTies(
      essayPool,
      (e) => e.avgWords,
      (e) => dName(e.participant),
      "max"
    );
    if (essay) {
      awards.push({
        id: "group-essay",
        title: language === "hinglish" ? "Novel Writer" : "The Essay Writer",
        subtitle:
          language === "hinglish"
            ? "Read More dabana padta hai inke liye"
            : "Longest average message length",
        winner: essay.winnerNames.join(" & "),
        statLabel: `${essay.score} words/msg`,
        icon: "scroll",
        isTie: essay.isTie,
      });
    }
  }

  // 7. The Meme Supplier
  const mediaPool = lb.filter((e) => e.mediaCount >= 3);
  if (mediaPool.length > 0) {
    const meme = resolveWinnerWithTies(
      mediaPool,
      (e) => e.mediaCount,
      (e) => dName(e.participant),
      "max"
    );
    if (meme) {
      awards.push({
        id: "meme-supplier",
        title: language === "hinglish" ? "Meme Dealer" : "The Meme Supplier",
        subtitle:
          language === "hinglish"
            ? "Sticker, photo, reel sab yahin se aata hai"
            : "Most media items shared",
        winner: meme.winnerNames.join(" & "),
        statLabel: `${meme.score} media`,
        icon: "image",
        isTie: meme.isTie,
      });
    }
  }

  // 8. The Link Dealer
  const linkPool = lb.filter((e) => e.linkCount >= 3);
  if (linkPool.length > 0) {
    const linker = resolveWinnerWithTies(
      linkPool,
      (e) => e.linkCount,
      (e) => dName(e.participant),
      "max"
    );
    if (linker) {
      awards.push({
        id: "link-dealer",
        title: language === "hinglish" ? "Link Forwarder" : "The Link Dealer",
        subtitle:
          language === "hinglish"
            ? "Har topic pe ek link ready"
            : "Most URLs shared in the chat",
        winner: linker.winnerNames.join(" & "),
        statLabel: `${linker.score} links`,
        icon: "link",
        isTie: linker.isTie,
      });
    }
  }

  // 9. The Double Texter
  const dtPool = lb.filter((e) => e.doubleTextSequences >= 3);
  if (dtPool.length > 0) {
    const dt = resolveWinnerWithTies(
      dtPool,
      (e) => e.doubleTextSequences,
      (e) => dName(e.participant),
      "max"
    );
    if (dt) {
      awards.push({
        id: "group-double-texter",
        title:
          language === "hinglish" ? "Burst Mode Champion" : "The Double Texter",
        subtitle:
          language === "hinglish"
            ? "Enter dabane ki aadat hi nahi chhooti"
            : "Most multi-message bursts in a row",
        winner: dt.winnerNames.join(" & "),
        statLabel: `${dt.score} bursts`,
        icon: "layers",
        isTie: dt.isTie,
      });
    }
  }

  // 10. The Weekend Warrior (approximated by consistency/active days if weekend breakdown not per-member; let's check topConsistent)
  const consistentPool: GroupLeaderboardEntry[] = lb.filter(
    (e) => e.activeDays >= 3
  );
  if (consistentPool.length > 0) {
    const warrior = resolveWinnerWithTies(
      consistentPool,
      (e) => e.activeDays,
      (e) => dName(e.participant),
      "max"
    );
    if (warrior) {
      awards.push({
        id: "most-consistent",
        title:
          language === "hinglish" ? "Daily Attendance" : "Most Consistent",
        subtitle:
          language === "hinglish"
            ? "Har roz haaziri lagti hai group mein"
            : "Active on the highest number of days",
        winner: warrior.winnerNames.join(" & "),
        statLabel: `${warrior.score} active days`,
        icon: "flame",
        isTie: warrior.isTie,
      });
    }
  }

  return awards;
}
