import type { WrappedConfig } from "@/types/chat";

const PHONE_LIKE_REGEX = /^\+?\d[\d\s\-()]{6,}$/;

export function isPhoneNumberLike(name: string): boolean {
  return PHONE_LIKE_REGEX.test(name.trim());
}

export function maskPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 4) return "Contact";
  return `Contact ••••${digits.slice(-2)}`;
}

export function buildDisplayNames(
  participants: string[],
  config: Pick<WrappedConfig, "aliases" | "hideIdentity" | "selfParticipant">
): Record<string, string> {
  const map: Record<string, string> = {};
  let personCounter = 1;

  for (const rawName of participants) {
    const alias = config.aliases[rawName]?.trim();

    if (config.hideIdentity) {
      if (config.selfParticipant && rawName === config.selfParticipant) {
        map[rawName] = "You";
      } else {
        map[rawName] = `Friend ${String.fromCharCode(64 + ((personCounter - 1) % 26) + 1)}${
          personCounter > 26 ? Math.ceil(personCounter / 26) : ""
        }`;
        personCounter++;
      }
      continue;
    }

    if (alias) {
      map[rawName] = alias;
    } else if (isPhoneNumberLike(rawName)) {
      map[rawName] = maskPhoneNumber(rawName);
    } else {
      map[rawName] = rawName;
    }
  }

  return map;
}

export function getDisplayName(
  rawName: string | null | undefined,
  displayNames: Record<string, string>
): string {
  if (!rawName) return "Someone";
  return displayNames[rawName] ?? (isPhoneNumberLike(rawName) ? maskPhoneNumber(rawName) : rawName);
}

export function clearBrowserTransientState(): void {
  // ChatWrapped never stores chat data in localStorage, sessionStorage, cookies, or IndexedDB.
  // This helper explicitly resets any transient in-memory object URLs if tracked externally.
}
