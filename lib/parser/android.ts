import { parseDateParts, parseTimeParts, type RawDateParts, type RawTimeParts } from "./date-parser";

export interface RawMatchedLine {
  platform: "android" | "ios";
  date: RawDateParts;
  time: RawTimeParts;
  body: string;
}

// Android examples:
// 12/06/2026, 10:32 PM - Koshik: Hello bro
// 12/06/2026, 22:32 - Friend: What's up?
// 12/06/26 22:32:10 - Koshik: Hi
// 2026-06-12, 10:32 pm - +91 98765 43210: Namaste
const ANDROID_LINE_REGEX =
  /^(\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap]\.?[Mm]\.?)?)\s*[-–—]\s+([\s\S]*)$/;

export function matchAndroidLine(cleanedLine: string): RawMatchedLine | null {
  const m = cleanedLine.match(ANDROID_LINE_REGEX);
  if (!m) return null;

  const date = parseDateParts(m[1]);
  const time = parseTimeParts(m[2]);
  if (!date || !time) return null;

  return {
    platform: "android",
    date,
    time,
    body: m[3] ?? "",
  };
}
