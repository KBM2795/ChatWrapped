import type {
  ChatMessage,
  DateOrder,
  MessageType,
  ParsedChatResult,
} from "@/types/chat";
import { matchAndroidLine, type RawMatchedLine } from "./android";
import { matchIosLine } from "./ios";
import {
  buildTimestamp,
  cleanWhatsAppLine,
  detectDateOrder,
} from "./date-parser";

const SYSTEM_EXACT_OR_PATTERN: RegExp[] = [
  /messages and calls are end-to-end encrypted/i,
  /^(you|.+?) created group\b/i,
  /^(you|.+?) added\b/i,
  /^(you|.+?) removed\b/i,
  /^(you|.+?) left$/i,
  /^(you|.+?) joined using/i,
  /^(you|.+?) changed (the )?(subject|group name|this group's icon|the group description)/i,
  /^(you|.+?) deleted (this group's icon|the group description)/i,
  /^(you|.+?) (were|are) now an admin/i,
  /^(you|.+?) turned (on|off) disappearing messages/i,
  /^(you|.+?) pinned a message/i,
  /security code changed/i,
  /your security code with .+ changed/i,
  /missed (voice|video) call/i,
  /this chat is with a business account/i,
  /you blocked this contact/i,
  /you unblocked this contact/i,
  /waiting for this message\.? this may take a while/i,
  /^-?\s*\[call\]$/i,
];

const MEDIA_PLACEHOLDER_PATTERNS: RegExp[] = [
  /^<media omitted>$/i,
  /^media omitted$/i,
  /^(image|video|audio|sticker|gif|document|contact card|location) omitted$/i,
  /^<attached:\s*.+>$/i,
  /\(file attached\)$/i,
  /^null$/i,
];

const DELETED_MESSAGE_PATTERNS: RegExp[] = [
  /^this message was deleted\.?$/i,
  /^you deleted this message\.?$/i,
  /^waiting for this message(?:\.?\s*this may take a while)?\.?$/i,
];

function isSystemBody(body: string): boolean {
  const trimmed = body.trim();
  return SYSTEM_EXACT_OR_PATTERN.some((re) => re.test(trimmed));
}

export function classifyContent(content: string): MessageType {
  const trimmed = content.trim();
  if (DELETED_MESSAGE_PATTERNS.some((re) => re.test(trimmed))) {
    return "deleted";
  }
  if (MEDIA_PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed))) {
    return "media";
  }
  return "text";
}

function splitSenderAndContent(body: string): {
  sender: string | null;
  content: string;
  isSystem: boolean;
} {
  if (isSystemBody(body)) {
    return { sender: null, content: body.trim(), isSystem: true };
  }

  const colonIdx = body.indexOf(": ");
  if (colonIdx > 0) {
    const potentialSender = body.slice(0, colonIdx).trim();
    const content = body.slice(colonIdx + 2);
    // Guard against system lines with ": " inside descriptions that weren't caught above
    if (
      potentialSender.length > 0 &&
      potentialSender.length <= 80 &&
      !potentialSender.includes("\n")
    ) {
      return {
        sender: potentialSender,
        content,
        isSystem: false,
      };
    }
  }

  // Handle empty message like "Koshik:" at line end
  if (body.endsWith(":") && body.length > 1 && body.length <= 80) {
    return {
      sender: body.slice(0, -1).trim(),
      content: "",
      isSystem: false,
    };
  }

  return { sender: null, content: body.trim(), isSystem: true };
}

interface IntermediateEntry {
  raw: RawMatchedLine;
  sender: string | null;
  contentLines: string[];
  isSystem: boolean;
  seq: number;
}

export interface ParseChatOptions {
  dateOrder?: DateOrder;
  onProgress?: (percent: number) => void;
}

export function parseWhatsAppChat(
  rawText: string,
  options: ParseChatOptions = {}
): ParsedChatResult {
  const { dateOrder = "auto", onProgress } = options;

  if (!rawText || rawText.trim().length === 0) {
    return {
      messages: [],
      participants: [],
      availableYears: [],
      dateRange: null,
      suggestedType: "individual",
      quality: {
        totalLines: 0,
        parsedMessages: 0,
        systemMessages: 0,
        unparsedLines: 0,
        parseConfidence: 0,
        detectedPlatform: "unknown",
        detectedDateOrder: "DMY",
        isDateAmbiguous: false,
        sampleRawDates: [],
      },
    };
  }

  const lines = rawText.split("\n");
  const totalLines = lines.length;
  const entries: IntermediateEntry[] = [];

  let current: IntermediateEntry | null = null;
  let unparsedLeadingOrInvalid = 0;
  let androidHits = 0;
  let iosHits = 0;

  const progressStep = Math.max(1000, Math.floor(totalLines / 25));

  for (let i = 0; i < totalLines; i++) {
    if (onProgress && i % progressStep === 0) {
      onProgress(Math.min(45, Math.round((i / totalLines) * 45)));
    }

    const cleaned = cleanWhatsAppLine(lines[i]);
    if (cleaned.length === 0) {
      if (current) {
        current.contentLines.push("");
      }
      continue;
    }

    // Check iOS first if line starts with '[' for fast path, else Android
    let matched: RawMatchedLine | null = null;
    if (cleaned.charCodeAt(0) === 91 /* '[' */) {
      matched = matchIosLine(cleaned);
    } else {
      matched = matchAndroidLine(cleaned) ?? matchIosLine(cleaned);
    }

    if (matched) {
      if (current) entries.push(current);
      if (matched.platform === "android") androidHits++;
      else iosHits++;

      const split = splitSenderAndContent(matched.body);
      current = {
        raw: matched,
        sender: split.sender,
        contentLines: [split.content],
        isSystem: split.isSystem,
        seq: entries.length,
      };
    } else if (current) {
      current.contentLines.push(cleaned);
    } else if (isSystemBody(cleaned)) {
      // WhatsApp Web exports often begin with an untimestamped encryption notice line
      continue;
    } else {
      unparsedLeadingOrInvalid++;
    }
  }

  if (current) entries.push(current);

  const dateDetection = detectDateOrder(
    entries.map((e) => ({ date: e.raw.date, time: e.raw.time })),
    dateOrder
  );

  const messages: ChatMessage[] = [];
  const participantCounts = new Map<string, number>();
  const yearsSet = new Set<number>();
  let systemMessages = 0;
  let invalidTimestampEntries = 0;

  for (let i = 0; i < entries.length; i++) {
    if (onProgress && i % progressStep === 0) {
      onProgress(45 + Math.round((i / entries.length) * 35));
    }

    const entry = entries[i];
    const ts = buildTimestamp(
      entry.raw.date,
      entry.raw.time,
      dateDetection.resolvedOrder
    );

    if (ts === null) {
      invalidTimestampEntries++;
      continue;
    }

    // Trim trailing empty lines added by blank separators between entries
    while (
      entry.contentLines.length > 1 &&
      entry.contentLines[entry.contentLines.length - 1] === ""
    ) {
      entry.contentLines.pop();
    }

    const content = entry.contentLines.join("\n").trim();
    const type: MessageType = entry.isSystem
      ? "system"
      : classifyContent(content);

    if (type === "system") {
      systemMessages++;
    } else if (entry.sender) {
      participantCounts.set(
        entry.sender,
        (participantCounts.get(entry.sender) ?? 0) + 1
      );
    }

    const year = new Date(ts).getFullYear();
    yearsSet.add(year);

    messages.push({
      id: `m-${entry.seq}`,
      timestamp: ts,
      sender: type === "system" ? null : entry.sender,
      content,
      type,
    });
  }

  // Chronological stable sort preserving original sequence for equal timestamps
  messages.sort((a, b) => {
    if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
    const seqA = Number(a.id.slice(2));
    const seqB = Number(b.id.slice(2));
    return seqA - seqB;
  });

  const participants = Array.from(participantCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const availableYears = Array.from(yearsSet).sort((a, b) => b - a);
  const dateRange =
    messages.length > 0
      ? {
          start: messages[0].timestamp,
          end: messages[messages.length - 1].timestamp,
        }
      : null;

  const nonEmptyLines = lines.filter((l) => l.trim().length > 0).length;
  const unparsedLines = unparsedLeadingOrInvalid + invalidTimestampEntries;
  const parseConfidence =
    entries.length === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            messages.length /
              Math.max(1, messages.length + unparsedLines)
          )
        );

  let detectedPlatform: "android" | "ios" | "mixed" | "unknown" = "unknown";
  if (androidHits > 0 && iosHits > 0) detectedPlatform = "mixed";
  else if (androidHits > 0) detectedPlatform = "android";
  else if (iosHits > 0) detectedPlatform = "ios";

  onProgress?.(85);

  return {
    messages,
    participants,
    availableYears,
    dateRange,
    suggestedType: participants.length > 2 ? "group" : "individual",
    quality: {
      totalLines: nonEmptyLines,
      parsedMessages: messages.length - systemMessages,
      systemMessages,
      unparsedLines,
      parseConfidence,
      detectedPlatform,
      detectedDateOrder: dateDetection.resolvedOrder,
      isDateAmbiguous: dateDetection.isAmbiguous,
      sampleRawDates: dateDetection.sampleRawDates,
    },
  };
}
