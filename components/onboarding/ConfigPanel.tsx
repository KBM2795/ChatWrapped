"use client";

import React from "react";
import {
  AlertTriangle,
  Calendar,
  EyeOff,
  Play,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import type {
  DateOrder,
  ParsedChatResult,
  WrappedConfig,
} from "@/types/chat";
import { Button } from "@/components/ui/button";
import { maskPhoneNumber, isPhoneNumberLike } from "@/lib/privacy";

interface ConfigPanelProps {
  parsed: ParsedChatResult;
  config: WrappedConfig;
  isDemo: boolean;
  demoMode?: "individual" | "group";
  onChangeConfig: (updater: (prev: WrappedConfig) => WrappedConfig) => void;
  onChangeDateOrder: (order: DateOrder) => void;
  onSelectZipEntry: (entryName: string) => void;
  onGenerate: () => void;
  onReset: () => void;
}

function formatDateShort(ts: number): string {
  if (!ts) return "—";
  return new Date(ts).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ConfigPanel({
  parsed,
  config,
  isDemo,
  demoMode,
  onChangeConfig,
  onChangeDateOrder,
  onSelectZipEntry,
  onGenerate,
  onReset,
}: ConfigPanelProps) {
  const { quality, dateRange, availableYears, participants, zipInfo } = parsed;

  const isLowQuality = quality.parseConfidence < 0.8 && quality.totalLines > 5;

  return (
    <section className="rounded-3xl border-2 border-[#18181a] bg-[#18181a] text-white p-4 sm:p-8 space-y-6 shadow-[8px_8px_0_rgba(11,11,12,0.2)] sm:shadow-[10px_10px_0_rgba(11,11,12,0.2)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase px-2 py-0.5 bg-[#53c619] text-[#18181a] font-bold">
              {isDemo
                ? `DEMO MODE (${demoMode?.toUpperCase()})`
                : "PARSED LOCALLY"}
            </span>
            <span className="text-xs font-mono text-white/60 uppercase">
              Platform: {quality.detectedPlatform}
            </span>
          </div>
          <h2
            className="text-2xl sm:text-3xl font-black uppercase text-white mt-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Configure your Wrapped
          </h2>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          <Trash2 className="w-3.5 h-3.5" />
          Clear &amp; Reset
        </Button>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Detected Type
          </div>
          <div className="text-base font-bold text-[#53c619] capitalize mt-0.5">
            {parsed.suggestedType} Chat
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Participants
          </div>
          <div className="text-base font-bold text-white mt-0.5">
            {participants.length} active
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Parsed Messages
          </div>
          <div className="text-base font-bold text-white mt-0.5">
            {quality.parsedMessages.toLocaleString()}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Actual Date Range
          </div>
          <div className="text-xs sm:text-sm font-bold text-white mt-1">
            {dateRange
              ? `${formatDateShort(dateRange.start)} – ${formatDateShort(
                  dateRange.end
                )}`
              : "—"}
          </div>
        </div>
      </div>

      {/* Multiple text files inside ZIP */}
      {zipInfo && zipInfo.allTextFiles.length > 1 && (
        <div className="p-4 rounded-xl bg-black/50 border border-[#53c619]/35 space-y-2">
          <div className="text-xs font-mono uppercase text-[#53c619]">
            Multiple chat .txt files found in ZIP
          </div>
          <select
            aria-label="Select chat file inside ZIP"
            value={zipInfo.selectedFileName}
            onChange={(e) => onSelectZipEntry(e.target.value)}
            className="w-full sm:w-auto h-10 px-3 rounded-lg bg-[#141418] border border-white/20 text-sm text-white"
          >
            {zipInfo.allTextFiles.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Date ambiguity or low parse quality warnings */}
      {(quality.isDateAmbiguous || isLowQuality) && (
        <div className="p-4 rounded-xl border border-amber-400/40 bg-amber-500/10 space-y-3">
          <div className="flex items-start gap-2.5 text-amber-200 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              {quality.isDateAmbiguous ? (
                <>
                  <div className="font-bold">
                    Date format looks ambiguous (e.g.{" "}
                    {quality.sampleRawDates.slice(0, 2).join(", ")})
                  </div>
                  <div className="text-xs text-amber-200/80 mt-0.5">
                    Pick whether your WhatsApp export uses DD/MM or MM/DD so months and days are never swapped.
                  </div>
                </>
              ) : (
                <>
                  <div className="font-bold">
                    Partial parse warning ({Math.round(quality.parseConfidence * 100)}% confidence)
                  </div>
                  <div className="text-xs text-amber-200/80 mt-0.5">
                    {quality.unparsedLines} lines did not match standard WhatsApp timestamps.
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "auto", label: "Auto-detect" },
                { id: "DMY", label: "DD/MM/YYYY" },
                { id: "MDY", label: "MM/DD/YYYY" },
                { id: "YMD", label: "YYYY/MM/DD" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeDateOrder(opt.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-mono border cursor-pointer ${
                  config.dateOrder === opt.id
                    ? "bg-[#53c619] text-[#18181a] border-[#53c619] font-bold"
                    : "bg-black/50 text-white/80 border-white/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main configuration grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Left: Conversation & Time Scope */}
        <div className="space-y-4 p-4 rounded-2xl bg-black/40 border border-white/10">
          <div>
            <label className="block text-xs font-mono uppercase text-white/65 mb-2">
              Conversation Experience
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["individual", "group"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onChangeConfig((c) => ({ ...c, conversationType: mode }))
                  }
                  className={`py-2.5 px-3 rounded-xl border text-sm font-bold capitalize flex items-center justify-center gap-2 cursor-pointer ${
                    config.conversationType === mode
                      ? "border-[#53c619] bg-[#53c619]/15 text-[#53c619]"
                      : "border-white/15 text-white/75"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="self-participant"
              className="block text-xs font-mono uppercase text-white/65 mb-1.5"
            >
              Which participant is you?
            </label>
            <select
              id="self-participant"
              value={config.selfParticipant ?? ""}
              onChange={(e) =>
                onChangeConfig((c) => ({
                  ...c,
                  selfParticipant: e.target.value || null,
                }))
              }
              className="w-full h-10 px-3 rounded-xl bg-[#141418] border border-white/20 text-sm text-white"
            >
              <option value="">Select yourself (optional)</option>
              {participants.map((p) => (
                <option key={p} value={p}>
                  {isPhoneNumberLike(p) ? maskPhoneNumber(p) : p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-white/65 mb-2">
              Time Period
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {(
                [
                  { id: "year", label: "Specific Year" },
                  { id: "all", label: "All Messages" },
                  { id: "custom", label: "Custom Range" },
                ] as const
              ).map((scope) => (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() =>
                    onChangeConfig((c) => ({ ...c, dateScope: scope.id }))
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-mono border cursor-pointer ${
                    config.dateScope === scope.id
                      ? "bg-[#53c619] text-[#18181a] border-[#53c619] font-bold"
                      : "border-white/15 text-white/75"
                  }`}
                >
                  {scope.label}
                </button>
              ))}
            </div>

            {config.dateScope === "year" && (
              <div className="flex flex-wrap gap-2 mt-2">
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() =>
                      onChangeConfig((c) => ({ ...c, selectedYear: yr }))
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-mono font-bold border cursor-pointer flex items-center gap-1.5 ${
                      config.selectedYear === yr
                        ? "border-[#53c619] bg-[#53c619]/15 text-[#53c619]"
                        : "border-white/15 text-white/75"
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    {yr}
                  </button>
                ))}
              </div>
            )}

            {config.dateScope === "custom" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                <input
                  type="date"
                  aria-label="Start date"
                  value={config.customStartDate ?? ""}
                  onChange={(e) =>
                    onChangeConfig((c) => ({
                      ...c,
                      customStartDate: e.target.value,
                    }))
                  }
                  className="h-10 px-3 rounded-lg bg-[#141418] border border-white/20 text-xs text-white"
                />
                <input
                  type="date"
                  aria-label="End date"
                  value={config.customEndDate ?? ""}
                  onChange={(e) =>
                    onChangeConfig((c) => ({
                      ...c,
                      customEndDate: e.target.value,
                    }))
                  }
                  className="h-10 px-3 rounded-lg bg-[#141418] border border-white/20 text-xs text-white"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-white/65 mb-2">
              Storytelling Language
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "en", label: "English" },
                  { id: "hinglish", label: "Hinglish" },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() =>
                    onChangeConfig((c) => ({ ...c, language: lang.id }))
                  }
                  className={`py-2 px-3 rounded-xl border text-sm font-bold cursor-pointer ${
                    config.language === lang.id
                      ? "border-[#53c619] bg-[#53c619]/15 text-[#53c619]"
                      : "border-white/15 text-white/75"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Privacy, Aliases & Participant Exclusions */}
        <div className="space-y-4 p-4 rounded-2xl bg-black/40 border border-white/10">
          <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-[#53c619]" />
              <div>
                <div className="text-sm font-bold text-white">
                  Anonymize names &amp; numbers
                </div>
                <div className="text-xs text-white/55">
                  Replaces names with You / Friend A, Friend B…
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Hide phone numbers and personal names"
              checked={config.hideIdentity}
              onChange={(e) =>
                onChangeConfig((c) => ({ ...c, hideIdentity: e.target.checked }))
              }
              className="accent-[#53c619] w-4 h-4 cursor-pointer"
            />
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            <div className="text-xs font-mono uppercase text-white/65">
              Display Aliases &amp; Participant Filter ({participants.length})
            </div>
            {participants.map((p) => {
              const isExcluded = config.excludedParticipants.includes(p);
              return (
                <div
                  key={p}
                  className="flex items-center gap-2 bg-[#141418] border border-white/10 rounded-lg px-2.5 py-1.5"
                >
                  <input
                    type="checkbox"
                    aria-label={`Include ${p}`}
                    checked={!isExcluded}
                    onChange={(e) => {
                      const include = e.target.checked;
                      onChangeConfig((c) => ({
                        ...c,
                        excludedParticipants: include
                          ? c.excludedParticipants.filter((x) => x !== p)
                          : [...c.excludedParticipants, p],
                      }));
                    }}
                    className="accent-[#53c619] w-4 h-4 shrink-0"
                  />
                  <span className="text-xs text-white/70 truncate w-20 sm:w-28 shrink-0">
                    {isPhoneNumberLike(p) ? maskPhoneNumber(p) : p}
                  </span>
                  <input
                    type="text"
                    placeholder="Custom alias..."
                    disabled={config.hideIdentity || isExcluded}
                    value={config.aliases[p] ?? ""}
                    onChange={(e) =>
                      onChangeConfig((c) => ({
                        ...c,
                        aliases: { ...c.aliases, [p]: e.target.value },
                      }))
                    }
                    className="flex-1 min-w-0 h-8 px-2 rounded bg-black/50 border border-white/15 text-xs text-white placeholder:text-white/30 disabled:opacity-40"
                  />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-mono text-white/60 mb-1">
                Reply Gap Cutoff (hrs)
              </label>
              <input
                type="number"
                min={1}
                max={48}
                value={config.replyGapThresholdHours}
                onChange={(e) =>
                  onChangeConfig((c) => ({
                    ...c,
                    replyGapThresholdHours: Math.max(
                      1,
                      Number(e.target.value) || 6
                    ),
                  }))
                }
                className="w-full h-9 px-2.5 rounded-lg bg-[#141418] border border-white/20 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-white/60 mb-1">
                Session Gap (hrs)
              </label>
              <input
                type="number"
                min={1}
                max={48}
                value={config.sessionGapThresholdHours}
                onChange={(e) =>
                  onChangeConfig((c) => ({
                    ...c,
                    sessionGapThresholdHours: Math.max(
                      1,
                      Number(e.target.value) || 6
                    ),
                  }))
                }
                className="w-full h-9 px-2.5 rounded-lg bg-[#141418] border border-white/20 text-xs text-white"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2 text-xs font-mono text-white/60">
          <RefreshCw className="w-3.5 h-3.5 text-[#53c619]" />
          <span>All analytics run strictly in your browser memory</span>
        </div>
        <Button type="button" variant="acid" size="lg" onClick={onGenerate}>
          <Play className="w-4 h-4 fill-current" />
          Open My Wrapped Story
        </Button>
      </div>
    </section>
  );
}
