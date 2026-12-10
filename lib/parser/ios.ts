import { parseDateParts, parseTimeParts, type RawDateParts, type RawTimeParts } from "./date-parser";
import type { RawMatchedLine } from "./android";

// iOS examples:
// [12/06/2026, 10:32:45 PM] Koshik: Hello bro
// [12/06/2026, 22:32:45] Friend: What's up?
// [12/06/26, 10:32 PM] +91 98765 43210: Namaste
// [2026-06-12 22:32:45] Koshik: Hi
const IOS_LINE_REGEX =
  /^\[(\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap]\.?[Mm]\.?)?)\]\s+([\s\S]*)$/;

export function matchIosLine(cleanedLine: string): RawMatchedLine | null {
  const m = cleanedLine.match(IOS_LINE_REGEX);
  if (!m) return null;

  const date = parseDateParts(m[1]);
  const time = parseTimeParts(m[2]);
  if (!date || !time) return null;

  return {
    platform: "ios",
    date,
    time,
    body: m[3] ?? "",
  };
}
