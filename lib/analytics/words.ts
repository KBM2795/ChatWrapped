import type { PhraseEntry, WordEntry } from "@/types/chat";

const STOP_WORDS = new Set([
  // English common stop words & chat filler
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for",
  "not", "on", "with", "he", "as", "you", "do", "at", "this", "but", "his",
  "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my",
  "one", "all", "would", "there", "their", "what", "so", "up", "out", "if",
  "about", "who", "get", "which", "go", "me", "when", "make", "can", "like",
  "time", "no", "just", "him", "know", "take", "into", "year", "your", "good",
  "some", "could", "them", "see", "other", "than", "then", "now", "look",
  "only", "come", "its", "over", "think", "also", "back", "after", "use",
  "two", "how", "our", "work", "first", "well", "way", "even", "new", "want",
  "because", "any", "these", "give", "day", "most", "us", "is", "are", "was",
  "were", "been", "has", "had", "did", "does", "am", "im", "i'm", "it's",
  "its", "you're", "dont", "don't", "didn't", "cant", "can't", "wont", "won't",
  "yeah", "yes", "yep", "nope", "ok", "okay", "okk", "okkk", "hmm", "hmmm",
  "oh", "ooh", "ah", "uh", "um", "hi", "hey", "hello", "bye", "lol", "lmao",
  "haha", "hahaha", "hehe", "pls", "plz", "please", "thank", "thanks", "ty",
  "tq", "np", "bro", "ya", "yr", "got", "going", "gonna", "wanna", "really",
  "very", "much", "more", "too", "here", "still", "right", "why", "where",
  "being", "having", "doing", "said", "told", "let", "lets", "let's", "that's",
  "whats", "what's", "i'll", "i've", "we're", "they're",
  // System/placeholder artifacts
  "media", "omitted", "deleted", "message", "attached", "file", "image",
  "video", "audio", "sticker", "gif", "document", "forwarded", "call",
  "http", "https", "www", "com", "in", "org", "net", "null", "undefined",
  // Common Hinglish function stop words (grammatical glue)
  "hai", "hain", "tha", "thi", "the", "ho", "hota", "hoti", "hote", "hua",
  "hui", "hue", "ko", "ka", "ki", "ke", "se", "me", "mein", "pe", "par",
  "ne", "na", "nahi", "nhi", "nai", "haan", "han", "ha", "kya", "kyu",
  "kyun", "kyunki", "aur", "bhi", "toh", "to", "ye", "yeh", "wo", "woh",
  "is", "us", "un", "in", "ab", "abhi", "hi", "tu", "tum", "aap", "main",
  "hum", "mera", "meri", "mere", "tera", "teri", "tere", "apna", "apni",
  "apne", "koi", "kuch", "sab", "ek", "do", "kar", "karo", "karna", "karke",
  "raha", "rahi", "rahe", "gaya", "gayi", "gaye", "ja", "jaa", "aa", "le",
  "de", "diya", "liya", "tha", "hoga", "hogi", "honge", "mat", "bas", "sirf",
  "pehle", "baad", "phir", "fir", "jab", "tab", "agar", "magar", "lekin",
  "par", "waise", "aise", "jaise", "kaise", "kahan", "kab", "kaun", "kitna",
  // Devanagari common stop words
  "है", "हैं", "था", "थी", "थे", "को", "का", "की", "के", "से", "में", "पर",
  "ने", "नहीं", "हाँ", "क्या", "और", "भी", "तो", "यह", "वह", "मैं", "हम", "तुम",
  "आप", "एक", "कर", "रहा", "रही", "रहे", "हो", "गया", "गई", "ही", "था", "कि",
]);

export const HINGLISH_VOCAB = new Set([
  "bhai", "yaar", "yar", "dost", "acha", "achha", "accha", "mast", "sahi",
  "badiya", "badhiya", "ekdum", "matlab", "scene", "chill", "pakka", "arre",
  "arey", "chal", "chalo", "suno", "batao", "bata", "bolo", "bol", "samjha",
  "samjhi", "jugaad", "jugad", "bakwas", "bindass", "solid", "bahut", "bohot",
  "zyada", "jyada", "thik", "theek", "ghar", "khana", "neend", "subah", "raat",
  "shaam", "kal", "aaj", "bhej", "bhejo", "dekho", "dekh", "mila", "milte",
  "pata", "lagta", "ruko", "ruk", "socho", "soch", "chutti", "paisa", "paise",
  "kaam", "dhandha", "maza", "mazaa", "kasam", "sach", "jhoot", "pagal",
  "khatam", "shuru", "jaldi", "aaram", "thoda", "thodi", "poora", "pura",
  "wala", "wali", "wale", "yaad", "bhool", "tension", "faltu", "behen",
  "bhaiya", "didi", "chacha", "mama", "chai", "coffee", "khush", "udaas",
  "gussa", "pyaar", "dosti", "shaadi", "birthday", "plan", "trip", "weekend",
  "office", "college", "class", "exam", "padhai", "bakchodi", "masti",
]);

const URL_REGEX = /https?:\/\/[^\s]+|www\.[^\s]+/gi;
const PHONE_REGEX = /\+?\d[\d\s\-()]{6,}\d/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const WORD_REGEX = /[\p{L}\p{M}][\p{L}\p{M}\p{N}'’-]{1,23}/gu;

export function stripUrlsAndSensitive(text: string): string {
  return text
    .replace(URL_REGEX, " ")
    .replace(EMAIL_REGEX, " ")
    .replace(PHONE_REGEX, " ");
}

export function countLinks(text: string): number {
  const matches = text.match(URL_REGEX);
  return matches ? matches.length : 0;
}

export function countRawWords(text: string): number {
  const cleaned = stripUrlsAndSensitive(text).trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return parts.length;
}

export function tokenizeMeaningfulWords(text: string): string[] {
  const cleaned = stripUrlsAndSensitive(text);
  const matches = cleaned.match(WORD_REGEX);
  if (!matches) return [];

  const result: string[] = [];
  for (const raw of matches) {
    const word = raw.toLowerCase().replace(/^['’-]+|['’-]+$/g, "");
    if (word.length < 2 || word.length > 24) continue;
    if (/^\d+$/.test(word)) continue;
    if (STOP_WORDS.has(word)) continue;
    result.push(word);
  }
  return result;
}

export function isHinglishWord(word: string): boolean {
  const lower = word.toLowerCase();
  if (HINGLISH_VOCAB.has(lower)) return true;
  // Also count Devanagari Hindi words if present
  return /[\u0900-\u097F]/.test(lower);
}

export function topEntriesFromMap(
  map: Map<string, number>,
  limit = 15
): WordEntry[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

export function extractBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (a === b) continue;
    bigrams.push(`${a} ${b}`);
  }
  return bigrams;
}

export function topPhrasesFromMap(
  map: Map<string, number>,
  limit = 10
): PhraseEntry[] {
  return Array.from(map.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([phrase, count]) => ({ phrase, count }));
}
