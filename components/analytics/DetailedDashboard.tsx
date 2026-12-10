"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
import {
  ArrowLeft,
  Award,
  Clock,
  Flame,
  Info,
  MessageSquare,
  Play,
  Share2,
  Trash2,
} from "lucide-react";
import type { WrappedResult, WrappedSlide } from "@/types/chat";
import { Button } from "@/components/ui/button";
import { formatDurationMs } from "@/lib/analytics";
import { getDisplayName } from "@/lib/privacy";

interface DetailedDashboardProps {
  wrapped: WrappedResult;
  onReplayStory: () => void;
  onBackToConfig: () => void;
  onShareSlide: (slide: WrappedSlide) => void;
  onReset: () => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function DetailedDashboard({
  wrapped,
  onReplayStory,
  onBackToConfig,
  onShareSlide,
  onReset,
}: DetailedDashboardProps) {
  const { analytics, awards, displayNames, yearLabel, isPartialYear, actualDateRange } =
    wrapped;

  const dName = (raw: string) => getDisplayName(raw, displayNames);

  const dateRangeStr =
    actualDateRange.start > 0
      ? `${new Date(actualDateRange.start).toLocaleDateString()} – ${new Date(
          actualDateRange.end
        ).toLocaleDateString()}`
      : "—";

  // Find max heatmap cell for opacity scaling
  const maxHeat = Math.max(
    1,
    ...analytics.hourlyHeatmap.flatMap((row) => row)
  );

  return (
    <div className="space-y-8 text-white">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl border-2 border-[#18181a] bg-[#18181a] text-white shadow-[10px_10px_0_rgba(11,11,12,0.2)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase px-2 py-0.5 bg-[#53c619] text-[#18181a] font-bold">
              DETAILED ANALYTICS // {yearLabel}
            </span>
            {isPartialYear && (
              <span className="text-xs font-mono text-amber-300">
                Partial export range: {dateRangeStr}
              </span>
            )}
          </div>
          <h2
            className="text-2xl sm:text-3xl font-black uppercase text-white mt-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Deep Dive Stats
          </h2>
          <p className="text-xs font-mono text-white/60 mt-1">
            Actual data window: {dateRangeStr}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="acid" size="sm" onClick={onReplayStory}>
            <Play className="w-3.5 h-3.5 fill-current" />
            Watch Story
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const summary = wrapped.slides[wrapped.slides.length - 1];
              if (summary) onShareSlide(summary);
            }}
          >
            <Share2 className="w-3.5 h-3.5" />
            Share / Video
          </Button>
          <Button
            type="button"
            variant="dark"
            size="sm"
            onClick={onBackToConfig}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Settings
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            <Trash2 className="w-3.5 h-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#111114] border border-white/15">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Total Messages
          </div>
          <div
            className="text-3xl font-black text-[#53c619] mt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {analytics.totalMessages.toLocaleString()}
          </div>
          <div className="text-xs text-white/60 mt-1">
            {analytics.totalWords.toLocaleString()} words written
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111114] border border-white/15">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Active Days
          </div>
          <div
            className="text-3xl font-black text-white mt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {analytics.activeDays}
          </div>
          <div className="text-xs text-white/60 mt-1">
            {analytics.kind === "individual"
              ? `Longest streak: ${analytics.longestStreakDays} days`
              : `Avg ${analytics.avgMessagesPerActiveDay} msgs/day`}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111114] border border-white/15">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Media &amp; Links
          </div>
          <div
            className="text-3xl font-black text-white mt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {analytics.totalMedia.toLocaleString()}
          </div>
          <div className="text-xs text-white/60 mt-1">
            {analytics.totalLinks.toLocaleString()} links shared
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111114] border border-white/15">
          <div className="text-[11px] font-mono text-white/55 uppercase">
            Peak Window
          </div>
          <div
            className="text-2xl font-black text-[#ffe600] mt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {analytics.mostActiveMonth?.label ?? "—"}
          </div>
          <div className="text-xs text-white/60 mt-1">
            {analytics.mostActiveWeekday?.label ?? "—"}s •{" "}
            {analytics.mostActiveHour
              ? `${analytics.mostActiveHour.hour}:00`
              : "—"}
          </div>
        </div>
      </div>

      {/* Charts Row 1: Monthly Activity + Weekday Distribution */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#53c619]" />
              Monthly Message Volume
            </h3>
            <span className="text-xs font-mono text-white/50">
              {analytics.monthlyActivity.length} months
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlyActivity}>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#9ca3af"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181a",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#53c619"
                  strokeWidth={2.5}
                  fill="rgba(24,242,74,0.18)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#53c619]" />
              Weekday Distribution
            </h3>
            <span className="text-xs font-mono text-white/50">
              Peak: {analytics.mostActiveWeekday?.label ?? "—"}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weekdayActivity}>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#9ca3af"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181a",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                />
                <Bar dataKey="count" fill="#53c619" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 7x24 Hourly Activity Heatmap */}
      <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-4 overflow-x-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#53c619]" />
            Hourly Activity Heatmap (Local Export Time)
          </h3>
          <span className="text-xs font-mono text-white/50">00:00 → 23:00</span>
        </div>

        <div className="min-w-[600px] space-y-1.5">
          <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-[10px] font-mono text-white/45 text-center">
            <span />
            {Array.from({ length: 24 }).map((_, hr) => (
              <span key={hr}>{hr}</span>
            ))}
          </div>
          {analytics.hourlyHeatmap.map((row, dayIdx) => (
            <div
              key={WEEKDAYS[dayIdx]}
              className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 items-center"
            >
              <span className="text-[11px] font-mono text-white/65">
                {WEEKDAYS[dayIdx]}
              </span>
              {row.map((val, hr) => {
                const intensity = val === 0 ? 0.06 : Math.max(0.2, val / maxHeat);
                return (
                  <div
                    key={hr}
                    title={`${WEEKDAYS[dayIdx]} ${hr}:00 — ${val} messages`}
                    className="h-5 rounded-[3px] border border-white/5"
                    style={{
                      backgroundColor:
                        val === 0
                          ? "rgba(255,255,255,0.04)"
                          : `rgba(24, 242, 74, ${intensity.toFixed(2)})`,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Individual-specific or Group-specific panels */}
      {analytics.kind === "individual" ? (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Participant Contribution & Reply Stats */}
          <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-4">
            <h3 className="font-bold text-white">
              Participant Breakdown &amp; Reply Speed
            </h3>
            <div className="space-y-3">
              {analytics.participants.map((p) => {
                const rep = analytics.replies.find(
                  (r) => r.participant === p.participant
                );
                const sess = analytics.sessions.starters.find(
                  (s) => s.participant === p.participant
                );
                return (
                  <div
                    key={p.participant}
                    className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">
                        {dName(p.participant)}
                      </span>
                      <span className="font-mono text-xs text-[#53c619]">
                        {p.count.toLocaleString()} msgs ({p.percentage}%)
                      </span>
                    </div>
                    <div className="text-xs font-mono text-white/65 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Avg words/msg: {p.avgWords}</span>
                      {rep && rep.measuredReplies > 0 && (
                        <span>
                          Median reply: {formatDurationMs(rep.medianMs)} (fastest{" "}
                          {formatDurationMs(rep.fastestMs)})
                        </span>
                      )}
                      {sess && <span>Starts: {sess.count} sessions</span>}
                    </div>
                  </div>
                );
              })}
              <p className="text-xs font-mono text-white/50">
                Total sessions: {analytics.sessions.totalSessions} (≥{" "}
                {analytics.sessions.sessionGapThresholdHours}h gap) • Excluded{" "}
                {analytics.excludedLongGapsTotal} breaks &gt;{" "}
                {analytics.replyGapThresholdHours}h from reply speeds.
              </p>
            </div>
          </div>

          {/* Reply Time Distribution */}
          <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-3">
            <h3 className="font-bold text-white">Reply-Time Distribution</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.replyDistributionBuckets}>
                  <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
                  <XAxis dataKey="label" stroke="#9ca3af" fontSize={11} />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181a",
                      border: "1px solid rgba(255,255,255,0.2)",
                      borderRadius: "8px",
                      color: "#fff",
                    }}
                  />
                  <Bar dataKey="count" fill="#ffe600" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white">
              Group Leaderboard ({analytics.leaderboard.length} active members)
            </h3>
            <span className="text-xs font-mono text-white/55">
              Sessions: {analytics.sessionGapStats.totalSessions}
            </span>
          </div>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/15 text-white/55 font-mono uppercase text-[11px]">
              <tr>
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Participant</th>
                <th className="py-2 pr-3">Messages</th>
                <th className="py-2 pr-3">Share</th>
                <th className="py-2 pr-3">Avg Words</th>
                <th className="py-2 pr-3">Active Days</th>
                <th className="py-2 pr-3">Emojis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {analytics.leaderboard.map((row) => (
                <tr key={row.participant} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-3 font-mono text-[#53c619]">
                    {row.rank}
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-white">
                    {dName(row.participant)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono">
                    {row.count.toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-mono">{row.percentage}%</td>
                  <td className="py-2.5 pr-3 font-mono">{row.avgWords}</td>
                  <td className="py-2.5 pr-3 font-mono">{row.activeDays}</td>
                  <td className="py-2.5 pr-3 font-mono">{row.emojiCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Top Words, Emojis & Awards */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-3">
          <h3 className="font-bold text-white">Top Meaningful Words</h3>
          <div className="flex flex-wrap gap-2">
            {analytics.topWords.slice(0, 12).map((w) => (
              <span
                key={w.word}
                className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/15 text-xs font-mono"
              >
                <span className="text-[#53c619] font-bold">{w.word}</span>{" "}
                <span className="text-white/60">({w.count})</span>
              </span>
            ))}
            {analytics.topWords.length === 0 && (
              <span className="text-xs text-white/50">No word data available.</span>
            )}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-3">
          <h3 className="font-bold text-white">Top Emojis</h3>
          <div className="flex flex-wrap gap-2">
            {analytics.topEmojis.slice(0, 10).map((e) => (
              <span
                key={e.emoji}
                className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-sm font-mono flex items-center gap-1.5"
              >
                <span>{e.emoji}</span>
                <span className="text-xs text-white/65">{e.count}</span>
              </span>
            ))}
            {analytics.topEmojis.length === 0 && (
              <span className="text-xs text-white/50">No emojis found.</span>
            )}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-white/15 bg-[#111114] space-y-3">
          <h3 className="font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-[#53c619]" />
            Earned Awards
          </h3>
          <div className="space-y-2">
            {awards.map((a) => (
              <div
                key={a.id}
                className="p-2.5 rounded-lg bg-black/50 border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#53c619] uppercase">
                    {a.title}
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    {a.winner}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-white/65 shrink-0">
                  {a.statLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Methodology note */}
      <div className="p-5 rounded-2xl border border-white/10 bg-[#0d0d10] space-y-2 text-xs text-white/65 leading-relaxed">
        <div className="flex items-center gap-2 text-white font-bold font-mono uppercase">
          <Info className="w-4 h-4 text-[#53c619]" />
          How these statistics are calculated
        </div>
        <p>
          System notifications (encryption notices, call logs, group edits) are excluded from all message counts and word charts. Reply speed measures the time from another person&apos;s message to your first response, excluding breaks longer than {wrapped.config.replyGapThresholdHours} hours so overnight sleep doesn&apos;t skew averages. New conversation sessions start after {wrapped.config.sessionGapThresholdHours}+ hours of inactivity. Raw message contents are never displayed in full or stored anywhere.
        </p>
      </div>
    </div>
  );
}
