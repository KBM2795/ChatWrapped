import type { DateOrder, ResolvedDateOrder } from "@/types/chat";

export interface RawDateParts {
  p1: number;
  p2: number;
  p3: number;
  rawDate: string;
}

export interface RawTimeParts {
  hour: number;
  minute: number;
  second: number;
  meridiem: "AM" | "PM" | null;
}

const INVISIBLE_DIRECTION_REGEX = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const UNICODE_SPACES_REGEX = /[\u00a0\u202f\u2000-\u200b]/g;

export function cleanWhatsAppLine(line: string): string {
  return line
    .replace(INVISIBLE_DIRECTION_REGEX, "")
    .replace(UNICODE_SPACES_REGEX, " ")
    .replace(/\r$/, "");
}

export function parseDateParts(rawDate: string): RawDateParts | null {
  const m = rawDate.trim().match(/^(\d{1,4})[\/\-.](\d{1,2})[\/\-.](\d{1,4})$/);
  if (!m) return null;
  const p1 = Number(m[1]);
  const p2 = Number(m[2]);
  const p3 = Number(m[3]);
  if (!Number.isFinite(p1) || !Number.isFinite(p2) || !Number.isFinite(p3)) {
    return null;
  }
  return { p1, p2, p3, rawDate: rawDate.trim() };
}

export function parseTimeParts(rawTime: string): RawTimeParts | null {
  const normalized = rawTime
    .replace(UNICODE_SPACES_REGEX, " ")
    .trim()
    .toUpperCase()
    .replace(/\./g, "");

  const m = normalized.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/);
  if (!m) return null;

  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const second = m[3] ? Number(m[3]) : 0;
  const meridiem = (m[4] as "AM" | "PM" | undefined) ?? null;

  if (minute < 0 || minute > 59 || second < 0 || second > 59) return null;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === "AM") {
      if (hour === 12) hour = 0;
    } else {
      if (hour !== 12) hour += 12;
    }
  } else {
    if (hour < 0 || hour > 23) return null;
  }

  return { hour, minute, second, meridiem };
}

export function expandYear(y: number): number {
  if (y >= 100) return y;
  return y <= 69 ? 2000 + y : 1900 + y;
}

export function buildTimestamp(
  date: RawDateParts,
  time: RawTimeParts,
  order: ResolvedDateOrder
): number | null {
  let year: number;
  let month: number;
  let day: number;

  if (order === "YMD") {
    year = expandYear(date.p1);
    month = date.p2;
    day = date.p3;
  } else if (order === "MDY") {
    month = date.p1;
    day = date.p2;
    year = expandYear(date.p3);
  } else {
    day = date.p1;
    month = date.p2;
    year = expandYear(date.p3);
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1990 || year > 2100) {
    return null;
  }

  const d = new Date(year, month - 1, day, time.hour, time.minute, time.second, 0);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d.getTime();
}

export interface DateDetectionSummary {
  resolvedOrder: ResolvedDateOrder;
  isAmbiguous: boolean;
  sampleRawDates: string[];
}

export function detectDateOrder(
  entries: Array<{ date: RawDateParts; time: RawTimeParts }>,
  preferredOrder: DateOrder = "auto"
): DateDetectionSummary {
  const sampleRawDates: string[] = [];
  for (const entry of entries) {
    if (!sampleRawDates.includes(entry.date.rawDate)) {
      sampleRawDates.push(entry.date.rawDate);
      if (sampleRawDates.length >= 5) break;
    }
  }

  if (preferredOrder !== "auto") {
    return {
      resolvedOrder: preferredOrder,
      isAmbiguous: false,
      sampleRawDates,
    };
  }

  if (entries.length === 0) {
    return { resolvedOrder: "DMY", isAmbiguous: false, sampleRawDates };
  }

  let hasFourDigitFirst = false;
  let hasP1Over12 = false;
  let hasP2Over12 = false;

  for (const { date } of entries) {
    if (date.p1 >= 1000) hasFourDigitFirst = true;
    if (date.p1 > 12 && date.p1 < 100) hasP1Over12 = true;
    if (date.p2 > 12) hasP2Over12 = true;
  }

  if (hasFourDigitFirst) {
    return { resolvedOrder: "YMD", isAmbiguous: false, sampleRawDates };
  }

  if (hasP1Over12 && !hasP2Over12) {
    return { resolvedOrder: "DMY", isAmbiguous: false, sampleRawDates };
  }

  if (hasP2Over12 && !hasP1Over12) {
    return { resolvedOrder: "MDY", isAmbiguous: false, sampleRawDates };
  }

  // Neither p1 nor p2 exceeded 12 (or both did in malformed data).
  // Compare chronological monotonicity between DMY and MDY to pick the cleaner default,
  // while marking isAmbiguous = true so the UI exposes the date-format selector.
  const scoreOrder = (order: ResolvedDateOrder): { valid: number; inversions: number } => {
    let valid = 0;
    let inversions = 0;
    let prev = -Infinity;
    for (const { date, time } of entries) {
      const ts = buildTimestamp(date, time, order);
      if (ts === null) continue;
      valid++;
      if (ts < prev) inversions++;
      prev = ts;
    }
    return { valid, inversions };
  };

  const dmyScore = scoreOrder("DMY");
  const mdyScore = scoreOrder("MDY");

  let resolvedOrder: ResolvedDateOrder = "DMY";
  if (mdyScore.valid > dmyScore.valid) {
    resolvedOrder = "MDY";
  } else if (mdyScore.valid === dmyScore.valid && mdyScore.inversions < dmyScore.inversions) {
    resolvedOrder = "MDY";
  }

  return {
    resolvedOrder,
    isAmbiguous: !hasP1Over12 && !hasP2Over12,
    sampleRawDates,
  };
}
