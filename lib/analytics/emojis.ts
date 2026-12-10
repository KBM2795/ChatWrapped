import type { EmojiEntry } from "@/types/chat";

const EMOJI_BASE_REGEX = /\p{Extended_Pictographic}/u;
// Exclude plain digits, #, * which sometimes match Emoji component checks without variation selector
const KEYCAP_OR_REAL_EMOJI_REGEX = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3)/u;

let graphemeSegmenter: Intl.Segmenter | null = null;
function getSegmenter(): Intl.Segmenter | null {
  if (graphemeSegmenter) return graphemeSegmenter;
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    graphemeSegmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
  }
  return graphemeSegmenter;
}

export function extractEmojis(text: string): string[] {
  if (!text || !EMOJI_BASE_REGEX.test(text)) {
    return [];
  }

  const emojis: string[] = [];
  const segmenter = getSegmenter();

  if (segmenter) {
    for (const { segment } of segmenter.segment(text)) {
      if (KEYCAP_OR_REAL_EMOJI_REGEX.test(segment)) {
        // Normalize variation selectors slightly? Keep original grapheme for faithful rendering
        emojis.push(segment);
      }
    }
    return emojis;
  }

  const fallback = text.match(/[\p{Extended_Pictographic}\u200d\ufe0f]+/gu);
  return fallback ?? [];
}

export function topEmojisFromMap(
  map: Map<string, number>,
  limit = 12
): EmojiEntry[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([emoji, count]) => ({ emoji, count }));
}
