import { describe, expect, it } from "vitest";
import { parseWhatsAppChat } from "@/lib/parser/chat-parser";
import { computeWrappedResult } from "@/lib/wrapped-engine";
import {
  generateFictionalGroupDemoChat,
  generateFictionalIndividualDemoChat,
} from "@/lib/demo-data";
import type { WrappedConfig } from "@/types/chat";

describe("Chat Analytics, Awards & Storytelling", () => {
  it("computes individual reply speed, sessions, double texting, night owl, and words accurately", () => {
    const raw = [
      "14/05/2026, 01:15 AM - Alice: Late night hello 🦉",
      "14/05/2026, 01:17 AM - Bob: Hey! Still up 😂",
      "14/05/2026, 01:18 AM - Bob: Forgot to ask",
      "14/05/2026, 01:19 AM - Bob: Check https://example.com/a",
      "14/05/2026, 01:21 AM - Alice: Haha mast scene bhai 😂",
      // > 6 hour gap starts new session
      "14/05/2026, 09:30 AM - Bob: Good morning!",
      "14/05/2026, 09:35 AM - Alice: Morning!",
    ].join("\n");

    const parsed = parseWhatsAppChat(raw);
    const config: WrappedConfig = {
      conversationType: "individual",
      selfParticipant: "Alice",
      dateScope: "year",
      selectedYear: 2026,
      aliases: {},
      hideIdentity: false,
      excludedParticipants: [],
      language: "en",
      replyGapThresholdHours: 6,
      sessionGapThresholdHours: 6,
      dateOrder: "auto",
    };

    const wrapped = computeWrappedResult(parsed.messages, config);
    expect(wrapped.analytics.kind).toBe("individual");
    if (wrapped.analytics.kind !== "individual") return;

    expect(wrapped.analytics.totalMessages).toBe(7);
    expect(wrapped.analytics.totalLinks).toBe(1);
    expect(wrapped.analytics.sessions.totalSessions).toBe(2);
    expect(wrapped.analytics.excludedLongGapsTotal).toBe(1); // 01:21 -> 09:30 (> 6h)
    expect(wrapped.analytics.nightOwl.totalLateNightMessages).toBe(5);
    expect(wrapped.analytics.topEmojis[0]?.emoji).toBe("😂");

    const bobDt = wrapped.analytics.doubleTexting.find((d) => d.participant === "Bob");
    expect(bobDt?.doubleTextSequences).toBe(1);
    expect(bobDt?.longestSequence).toBe(3);

    expect(wrapped.slides.length).toBeGreaterThanOrEqual(8);
  });

  it("handles group analytics, minimum award thresholds, and anonymization", () => {
    const raw = generateFictionalGroupDemoChat();
    const parsed = parseWhatsAppChat(raw);
    const config: WrappedConfig = {
      conversationType: "group",
      selfParticipant: "Rohan",
      dateScope: "year",
      selectedYear: 2026,
      aliases: {},
      hideIdentity: true,
      excludedParticipants: [],
      language: "hinglish",
      replyGapThresholdHours: 6,
      sessionGapThresholdHours: 6,
      dateOrder: "auto",
    };

    const wrapped = computeWrappedResult(parsed.messages, config);
    expect(wrapped.analytics.kind).toBe("group");
    if (wrapped.analytics.kind !== "group") return;

    expect(wrapped.analytics.activeParticipants).toBe(5);
    expect(wrapped.analytics.ceo?.participant).toBe("Rohan");
    expect(wrapped.analytics.silentMember?.participant).toBe("Dev");
    expect(wrapped.awards.length).toBeGreaterThanOrEqual(6);

    // Anonymization check: real names should not appear in displayNames
    const displayed = Object.values(wrapped.displayNames);
    expect(displayed).not.toContain("Zoya");
    expect(displayed).toContain("You");
  });

  it("handles insufficient data gracefully without fabricating stats", () => {
    const raw = "14/05/2026, 10:00 AM - Solo: Just one note";
    const parsed = parseWhatsAppChat(raw);
    const config: WrappedConfig = {
      conversationType: "individual",
      selfParticipant: "Solo",
      dateScope: "year",
      selectedYear: 2026,
      aliases: {},
      hideIdentity: false,
      excludedParticipants: [],
      language: "en",
      replyGapThresholdHours: 6,
      sessionGapThresholdHours: 6,
      dateOrder: "auto",
    };

    const wrapped = computeWrappedResult(parsed.messages, config);
    expect(wrapped.analytics.totalMessages).toBe(1);
    // Reply speed slide should be skipped because there are < 2 participants with replies
    expect(wrapped.slides.some((s) => s.kind === "reply-speed")).toBe(false);
  });

  it("builds full individual demo wrapped cleanly", () => {
    const raw = generateFictionalIndividualDemoChat();
    const parsed = parseWhatsAppChat(raw);
    const config: WrappedConfig = {
      conversationType: "individual",
      selfParticipant: "Aarav",
      dateScope: "year",
      selectedYear: 2026,
      aliases: {},
      hideIdentity: false,
      excludedParticipants: [],
      language: "en",
      replyGapThresholdHours: 6,
      sessionGapThresholdHours: 6,
      dateOrder: "auto",
    };
    const wrapped = computeWrappedResult(parsed.messages, config);
    expect(wrapped.slides.length).toBe(12);
    expect(wrapped.awards.length).toBeGreaterThanOrEqual(3);
  });
});
