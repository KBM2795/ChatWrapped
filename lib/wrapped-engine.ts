import type { ChatMessage, WrappedConfig, WrappedResult } from "@/types/chat";
import { computeGroupAnalytics } from "./analytics/group";
import { filterMessagesForConfig } from "./analytics";
import { computeIndividualAnalytics } from "./analytics/messages";
import { generateGroupAwards, generateIndividualAwards } from "./awards";
import { buildDisplayNames } from "./privacy";
import { buildGroupSlides, buildIndividualSlides } from "./storytelling";

export function computeWrappedResult(
  allMessages: ChatMessage[],
  config: WrappedConfig
): WrappedResult {
  const filtered = filterMessagesForConfig(allMessages, config);
  const participantsInScope = Array.from(
    new Set(
      filtered
        .map((m) => m.sender)
        .filter((s): s is string => Boolean(s))
    )
  );

  const displayNames = buildDisplayNames(participantsInScope, config);

  const actualDateRange =
    filtered.length > 0
      ? {
          start: filtered[0].timestamp,
          end: filtered[filtered.length - 1].timestamp,
        }
      : { start: 0, end: 0 };

  let yearLabel = "All Time";
  let isPartialYear = false;

  if (config.dateScope === "year" && config.selectedYear !== null) {
    yearLabel = String(config.selectedYear);
    if (actualDateRange.start > 0 && actualDateRange.end > 0) {
      const startD = new Date(actualDateRange.start);
      const endD = new Date(actualDateRange.end);
      const spanDays =
        (actualDateRange.end - actualDateRange.start) / 86_400_000;
      if (spanDays < 300 || startD.getMonth() > 1 || endD.getMonth() < 10) {
        isPartialYear = true;
      }
    }
  } else if (config.dateScope === "custom") {
    yearLabel = `${config.customStartDate || "Start"} → ${
      config.customEndDate || "End"
    }`;
    isPartialYear = true;
  }

  if (config.conversationType === "group") {
    const analytics = computeGroupAnalytics(filtered, {
      sessionGapThresholdHours: config.sessionGapThresholdHours,
    });
    const awards = generateGroupAwards(analytics, displayNames, config.language);
    const slides = buildGroupSlides(
      analytics,
      awards,
      displayNames,
      config,
      yearLabel
    );
    return {
      config,
      analytics,
      awards,
      slides,
      actualDateRange,
      yearLabel,
      isPartialYear,
      displayNames,
    };
  }

  const analytics = computeIndividualAnalytics(filtered, {
    replyGapThresholdHours: config.replyGapThresholdHours,
    sessionGapThresholdHours: config.sessionGapThresholdHours,
  });
  const awards = generateIndividualAwards(
    analytics,
    displayNames,
    config.language
  );
  const slides = buildIndividualSlides(
    analytics,
    awards,
    displayNames,
    config,
    yearLabel
  );

  return {
    config,
    analytics,
    awards,
    slides,
    actualDateRange,
    yearLabel,
    isPartialYear,
    displayNames,
  };
}
