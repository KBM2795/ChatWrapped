"use client";

import React from "react";
import {
  AlertTriangle,
  EyeOff,
  Play,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type {
  DateOrder,
  ParsedChatResult,
  WrappedConfig,
} from "@/types/chat";
import { Button } from "@/components/ui/button";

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
  const { quality, dateRange, participants, zipInfo } = parsed;
  const isLowQuality = quality.parseConfidence < 0.8 && quality.totalLines > 5;

  return (
    <section className="rounded-3xl border-2 border-[#18181a] bg-[#18181a] text-white p-5 sm:p-8 space-y-6 shadow-[8px_8px_0_rgba(11,11,12,0.2)] sm:shadow-[10px_10px_0_rgba(11,11,12,0.2)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase px-2 py-0.5 bg-[#53c619] text-[#18181a] font-bold">
              {isDemo
                ? `DEMO MODE (${demoMode?.toUpperCase()})`
                : "AUTO-DETECTED LOCALLY"}
            </span>
            <span className="text-xs font-mono text-white/60 uppercase">
              {config.selectedYear ?? 2026} WRAPPED
            </span>
          </div>
          <h2
            className="text-2xl sm:text-3xl font-black uppercase text-white mt-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Ready for your Wrapped
          </h2>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          <Trash2 className="w-3.5 h-3.5" />
          Clear &amp; Reset
        </Button>
      </div>

      {/* Auto-detected summary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Detected Type
          </div>
          <div className="text-base font-bold text-[#53c619] capitalize mt-0.5">
            {config.conversationType} Chat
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
            Date Range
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

      {/* Multiple text files inside ZIP (only shown when needed) */}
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

      {/* Date ambiguity or low parse quality warnings (only shown when needed) */}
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

      {/* Only 2 user choices: Language (English / Hinglish) + Anonymize names & numbers */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
          <label className="block text-xs font-mono uppercase text-white/65">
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
                className={`py-2.5 px-3 rounded-xl border text-sm font-bold cursor-pointer transition ${
                  config.language === lang.id
                    ? "border-[#53c619] bg-[#53c619]/15 text-[#53c619]"
                    : "border-white/15 text-white/75 hover:border-white/30"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <label className="p-4 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between gap-3 cursor-pointer">
          <div className="flex items-center gap-3">
            <EyeOff className="w-5 h-5 text-[#53c619] shrink-0" />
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
            className="accent-[#53c619] w-5 h-5 cursor-pointer shrink-0"
          />
        </label>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2 text-xs font-mono text-white/60">
          <RefreshCw className="w-3.5 h-3.5 text-[#53c619]" />
          <span>All analytics run strictly in your browser memory</span>
        </div>
        <Button
          type="button"
          variant="acid"
          size="lg"
          className="w-full sm:w-auto"
          onClick={onGenerate}
        >
          <Play className="w-4 h-4 fill-current" />
          Open My Wrapped Story
        </Button>
      </div>
    </section>
  );
}
