import type { ChatMessage, WrappedConfig } from "@/types/chat";

export function filterMessagesForConfig(
  messages: ChatMessage[],
  config: WrappedConfig
): ChatMessage[] {
  const excluded = new Set(config.excludedParticipants);

  let startMs = -Infinity;
  let endMs = Infinity;

  if (config.dateScope === "year" && config.selectedYear !== null) {
    startMs = new Date(config.selectedYear, 0, 1, 0, 0, 0, 0).getTime();
    endMs = new Date(config.selectedYear, 11, 31, 23, 59, 59, 999).getTime();
  } else if (config.dateScope === "custom") {
    if (config.customStartDate) {
      const [y, m, d] = config.customStartDate.split("-").map(Number);
      if (y && m && d) {
        startMs = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
      }
    }
    if (config.customEndDate) {
      const [y, m, d] = config.customEndDate.split("-").map(Number);
      if (y && m && d) {
        endMs = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
      }
    }
  }

  return messages.filter((msg) => {
    if (msg.type === "system" || !msg.sender) return false;
    if (excluded.has(msg.sender)) return false;
    if (msg.timestamp < startMs || msg.timestamp > endMs) return false;
    return true;
  });
}

export function formatDurationMs(ms: number): string {
  if (ms <= 0) return "< 1s";
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) {
    return seconds > 0 && minutes < 10 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remMins = minutes % 60;
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
}

export function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${period}`;
}
