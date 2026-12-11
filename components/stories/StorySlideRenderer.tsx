"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { AwardItem, WrappedSlide } from "@/types/chat";
import { cn } from "@/lib/utils";

function AnimatedCounter({ value }: { value: string }) {
  const trimmed = value.trim();
  const isYear = /^(19|20|21)\d{2}$/.test(trimmed);
  const numericTarget = Number(trimmed.replace(/,/g, ""));
  const isPureInt =
    !isYear && /^\d[\d,]*$/.test(trimmed) && Number.isFinite(numericTarget);
  const [display, setDisplay] = useState(isPureInt ? 0 : value);

  useEffect(() => {
    if (!isPureInt) {
      setDisplay(value);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || numericTarget === 0) {
      setDisplay(numericTarget);
      return;
    }

    const duration = 650;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(numericTarget * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, isPureInt, numericTarget]);

  if (isPureInt && typeof display === "number") {
    return <>{display.toLocaleString()}</>;
  }
  return <>{value}</>;
}

type CardArchetype =
  | "rings-year"
  | "matte-ribbon"
  | "cream-blocks"
  | "petal-spotlight";

function getArchetype(slide: WrappedSlide): CardArchetype {
  switch (slide.kind) {
    case "intro":
    case "peak-month":
    case "busiest-day":
      return "rings-year";
    case "total-messages":
    case "total-chaos":
    case "reply-speed":
    case "double-text":
      return "matte-ribbon";
    case "word-of-year":
    case "group-vocab":
    case "leaderboard":
    case "awards":
      return "cream-blocks";
    default:
      return "petal-spotlight";
  }
}

function ChatWrappedTopMark({ darkOnLight }: { darkOnLight: boolean }) {
  return (
    <div className="relative z-20 flex justify-center">
      <img
        src="/icon.jpg"
        alt="ChatWrapped"
        className={cn(
          "w-9 h-9 rounded-full object-cover shadow-md",
          darkOnLight ? "ring-2 ring-[#18181a]" : "ring-2 ring-white/25"
        )}
      />
    </div>
  );
}

export function StorySlideRenderer({ slide }: { slide: WrappedSlide }) {
  const archetype = getArchetype(slide);
  const data = slide.data ?? {};
  const isLight = archetype === "rings-year" || archetype === "cream-blocks";

  // 1. ARCHETYPE A: Cream + Black Concentric Op-Art Rings + Giant Crimson-Red Stat + Black Footer
  if (archetype === "rings-year") {
    return (
      <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#efece6] text-[#18181a] select-none">
        {/* Top half concentric rings SVG */}
        <div className="relative flex-1 flex flex-col justify-between pt-20 sm:pt-16 pb-6 px-5 overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 500"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {[260, 220, 180, 140, 100, 60].map((r, i) => (
              <circle
                key={r}
                cx="200"
                cy="120"
                r={r}
                fill="none"
                stroke="#18181a"
                strokeWidth={i % 2 === 0 ? "22" : "18"}
              />
            ))}
            {[260, 220, 180, 140, 100, 60].map((r, i) => (
              <circle
                key={`b-${r}`}
                cx="200"
                cy="430"
                r={r}
                fill="none"
                stroke="#18181a"
                strokeWidth={i % 2 === 0 ? "22" : "18"}
              />
            ))}
          </svg>

          <ChatWrappedTopMark darkOnLight />

          <motion.div
            key={slide.id}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="relative z-10 my-auto text-center"
          >
            {slide.statPrimary && (
              <div
                className="font-black uppercase leading-[0.86] tracking-[-0.05em] text-[#e33519] drop-shadow-[0_4px_0_rgba(24,24,26,0.18)] break-words"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize:
                    slide.statPrimary.length <= 5
                      ? "clamp(4.2rem, 19vw, 6.2rem)"
                      : "clamp(2.4rem, 11vw, 3.6rem)",
                }}
              >
                <AnimatedCounter value={slide.statPrimary} />
              </div>
            )}
          </motion.div>

          <div className="relative z-10 text-center">
            <span className="inline-block px-3 py-1 rounded-full bg-[#18181a] text-[#efece6] font-mono text-[10px] font-bold uppercase tracking-widest">
              {slide.kicker}
            </span>
          </div>
        </div>

        {/* Matte Black Lower Band */}
        <div className="relative z-10 bg-[#18181a] text-[#efece6] px-6 py-7 pb-safe text-center space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
            {slide.headline}
          </h2>
          <p className="text-xs sm:text-sm text-[#efece6]/75 leading-relaxed">
            {slide.caption}
          </p>
        </div>
      </div>
    );
  }

  // 2. ARCHETYPE B: Matte Charcoal + Giant Lavender Stat + Sweeping Zebra Ribbon & Wire Lines
  if (archetype === "matte-ribbon") {
    const replies = Array.isArray(data.replies)
      ? (data.replies as Array<{
          name: string;
          medianLabel: string;
          withinFiveMinPct: number;
        }>)
      : null;

    return (
      <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#18181a] text-[#efece6] px-6 pt-20 sm:pt-16 pb-8 pb-safe select-none">
        {/* Thin wire curves + bottom-right zebra ribbon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 700"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <path
            d="M -20 560 C 90 470, 210 610, 420 430"
            fill="none"
            stroke="rgba(239,236,230,0.28)"
            strokeWidth="1.5"
          />
          <path
            d="M -20 620 C 120 520, 250 450, 420 520"
            fill="none"
            stroke="rgba(239,236,230,0.2)"
            strokeWidth="1.5"
          />
          {[0, 18, 36, 54, 72, 90, 108].map((offset) => (
            <path
              key={offset}
              d={`M ${150 + offset} 720 Q ${220 + offset} 570 ${380 + offset} 530`}
              fill="none"
              stroke="#efece6"
              strokeWidth="9"
            />
          ))}
        </svg>

        <ChatWrappedTopMark darkOnLight={false} />

        <motion.div
          key={slide.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 my-auto text-center space-y-4 max-h-[68dvh] overflow-y-auto"
        >
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#efece6]/65">
            {slide.kicker}
          </div>

          {slide.statPrimary && (
            <div
              className="font-black leading-[0.9] tracking-tight text-[#7d6bf2] break-words"
              style={{
                fontFamily: "var(--font-display)",
                fontSize:
                  slide.statPrimary.length <= 7
                    ? "clamp(3.4rem, 15vw, 5rem)"
                    : "clamp(2.4rem, 11vw, 3.6rem)",
              }}
            >
              <AnimatedCounter value={slide.statPrimary} />
            </div>
          )}

          <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-snug max-w-xs mx-auto">
            {slide.headline}
          </h2>

          <p className="text-sm text-[#efece6]/75 max-w-xs mx-auto leading-relaxed">
            {slide.caption}
          </p>

          {replies && (
            <div className="space-y-2 pt-2 max-w-xs mx-auto text-left">
              {replies.slice(0, 2).map((r, i) => (
                <div
                  key={r.name}
                  className="px-4 py-3 rounded-xl bg-white/[0.07] border border-white/10 flex items-center justify-between gap-2 text-sm sm:text-base"
                >
                  <span className="font-extrabold text-white truncate max-w-[60%]">
                    {i === 0 ? "⚡ " : ""}
                    {r.name}
                  </span>
                  <span className="text-[#7d6bf2] font-mono font-bold text-xs sm:text-sm shrink-0">
                    {r.medianLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <div className="relative z-10 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-white/45">
          <span>CHATWRAPPED</span>
          <span>@KOSHIK.AI</span>
        </div>
      </div>
    );
  }

  // 3. ARCHETYPE C: Warm Cream + Thin Black Loop Lines + Stacked Solid Black Pill Blocks + Colored Dots
  if (archetype === "cream-blocks") {
    const isAwards = Array.isArray(data.awards);
    const awardsList = isAwards ? (data.awards as AwardItem[]).slice(0, 4) : [];
    const blocks: string[] = [];
    if (Array.isArray(data.topWords)) {
      for (const w of (data.topWords as Array<{ word: string; count: number }>).slice(0, 5)) {
        blocks.push(`${w.word} · ${w.count}`);
      }
    } else if (Array.isArray(data.topFive)) {
      for (const row of (data.topFive as Array<{ rank: number; name: string; percentage: number }>).slice(0, 5)) {
        blocks.push(`#${row.rank} ${row.name} · ${row.percentage}%`);
      }
    }

    return (
      <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#efece6] text-[#18181a] px-6 pt-20 sm:pt-16 pb-8 pb-safe select-none">
        {/* Hand-drawn style thin black loop curves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 700"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <path
            d="M -20 90 C 110 20, 260 150, 380 40 C 310 170, 80 180, -20 260"
            fill="none"
            stroke="#18181a"
            strokeWidth="1.6"
          />
          <path
            d="M 420 240 C 260 220, 220 420, 420 510"
            fill="none"
            stroke="#18181a"
            strokeWidth="1.5"
          />
          <path
            d="M -20 640 C 120 560, 220 690, 320 610"
            fill="none"
            stroke="#18181a"
            strokeWidth="1.6"
          />
        </svg>

        {/* Scattered lime, crimson, and black dots bottom-right */}
        <div
          aria-hidden="true"
          className="absolute bottom-14 right-6 grid grid-cols-3 gap-2.5 pointer-events-none"
        >
          <span className="w-5 h-5 rounded-full bg-[#53c619]" />
          <span className="w-5 h-5 rounded-full bg-transparent" />
          <span className="w-5 h-5 rounded-full bg-[#e33519]" />
          <span className="w-5 h-5 rounded-full bg-[#18181a]" />
          <span className="w-5 h-5 rounded-full bg-[#53c619]" />
          <span className="w-5 h-5 rounded-full bg-[#18181a]" />
          <span className="w-5 h-5 rounded-full bg-[#e33519]" />
          <span className="w-5 h-5 rounded-full bg-[#18181a]" />
        </div>

        <ChatWrappedTopMark darkOnLight />

        <motion.div
          key={slide.id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 my-auto space-y-2 max-h-[68dvh] overflow-y-auto"
        >
          <div className="inline-block bg-[#18181a] text-[#efece6] px-3.5 py-2 font-bold text-sm sm:text-base tracking-tight">
            {slide.kicker}
          </div>

          {isAwards && awardsList.length > 0 ? (
            <div className="flex flex-col items-start gap-2 pt-1 w-full">
              {awardsList.map((a, idx) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="bg-[#18181a] text-[#efece6] px-4 py-2.5 max-w-full"
                >
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#53c619]">
                    {a.title}
                  </div>
                  <div
                    className="text-xl sm:text-2xl font-black leading-tight break-words"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {a.winner}
                  </div>
                </motion.div>
              ))}
            </div>
          ) : blocks.length > 0 ? (
            <div className="flex flex-col items-start gap-2 pt-1 w-full">
              {blocks.map((label, idx) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className={cn(
                    "bg-[#18181a] text-[#efece6] px-4 py-2 font-black tracking-tight max-w-full break-words leading-tight",
                    idx === 0 ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
                  )}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {label}
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="bg-[#18181a] text-[#efece6] px-4 py-3 font-black text-2xl">
              {slide.statPrimary || slide.headline}
            </div>
          )}

          {Array.isArray(data.topEmojis) && data.topEmojis.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {(data.topEmojis as Array<{ emoji: string; count: number }>)
                .slice(0, 5)
                .map((e) => (
                  <span
                    key={e.emoji}
                    className="inline-flex items-center gap-1.5 bg-[#18181a] text-[#efece6] px-3 py-1.5 text-sm font-mono font-bold"
                  >
                    <span className="text-base">{e.emoji}</span>
                    <span>{e.count}</span>
                  </span>
                ))}
            </div>
          )}

          <p className="text-xs sm:text-sm font-bold text-[#18181a]/80 pt-2 max-w-[260px]">
            {slide.caption}
          </p>
        </motion.div>

        <div className="relative z-10 flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-widest text-[#18181a]/55">
          <span>CHATWRAPPED</span>
          <span>@KOSHIK.AI</span>
        </div>
      </div>
    );
  }

  // 4. ARCHETYPE D: Open Editorial Spotlight & Summary (Zero boxy square containers!)
  const isSummary = slide.kind === "summary";
  const summaryData = data as Record<string, string | number | undefined>;
  const participantsData = Array.isArray(data.participants)
    ? (data.participants as Array<{ name: string; percentage: number; count?: number }>)
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#18181a] text-[#efece6] px-6 pt-20 sm:pt-16 pb-8 pb-safe select-none">
      {/* Radiating organic petal wire lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 700"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
      >
        <path
          d="M 200 280 C 120 40, 280 40, 200 280 C 370 110, 420 260, 200 280 C 410 380, 320 510, 200 280 C 260 540, 140 540, 200 280 C 70 500, -10 370, 200 280 C -20 240, 40 100, 200 280"
          fill="none"
          stroke="rgba(239,236,230,0.42)"
          strokeWidth="1.5"
        />
      </svg>

      <ChatWrappedTopMark darkOnLight={false} />

      <motion.div
        key={slide.id}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className={cn(
          "relative z-10 my-auto max-h-[68dvh] overflow-y-auto",
          isSummary ? "w-full space-y-5 pb-10" : "flex flex-col items-center text-center space-y-4"
        )}
      >
        {isSummary ? (
          <>
            <div className="space-y-1.5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#53c619] text-[#18181a] font-mono text-[10px] font-bold uppercase tracking-widest">
                {slide.kicker}
              </span>
              <h2
                className="text-3xl sm:text-4xl font-black text-white leading-tight pt-1"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {slide.headline}
              </h2>
            </div>

            {/* Clean 2-column x 4-row open typographic stat grid (8 cool stats, zero nested boxes) */}
            <div className="grid grid-cols-2 gap-x-4 divide-y divide-white/15 border-y border-white/15">
              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  Total Messages
                </div>
                <div
                  className="text-xl sm:text-2xl font-black text-[#53c619] truncate"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(summaryData.totalMessages?.toLocaleString?.() ?? slide.statPrimary ?? "0")}
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  {summaryData.totalWords ? "Words Written" : "Active Voices"}
                </div>
                <div
                  className="text-xl sm:text-2xl font-black text-white truncate"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(summaryData.totalWords ?? summaryData.activeParticipants ?? "—")}
                </div>
              </div>

              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  Active Days
                </div>
                <div className="text-base sm:text-lg font-extrabold text-white truncate">
                  {String(summaryData.activeDays ?? "—")}
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  {summaryData.longestStreak ? "Best Streak" : "Busiest Day"}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[#7d6bf2] truncate">
                  {String(summaryData.longestStreak ?? summaryData.busiestDay ?? "—")}
                </div>
              </div>

              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  Top Word
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[#53c619] truncate">
                  {String(summaryData.topWord ?? "—")}
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  Top Emoji
                </div>
                <div className="text-2xl leading-none pt-0.5">
                  {String(summaryData.topEmoji ?? "💬")}
                </div>
              </div>

              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  {summaryData.fastestReplier ? "Fastest Replier" : "Group CEO"}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-white truncate">
                  {String(summaryData.fastestReplier ?? summaryData.ceo ?? "—")}
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/55">
                  Night Owl
                </div>
                <div className="text-sm sm:text-base font-extrabold text-[#e33519] truncate">
                  {String(summaryData.nightOwl ?? "—")}
                </div>
              </div>
            </div>

            <p className="text-[11px] font-mono text-white/55 text-center">
              {slide.caption}
            </p>
          </>
        ) : (
          <>
            <span className="inline-block px-3 py-1 rounded-full bg-[#53c619] text-[#18181a] font-mono text-[10px] font-bold uppercase tracking-widest">
              {slide.kicker}
            </span>

            {slide.statPrimary && (
              <div
                className={cn(
                  "font-black leading-[0.9] tracking-tight break-words max-w-full",
                  slide.kind === "top-emoji"
                    ? "text-8xl py-2"
                    : "text-[clamp(2.8rem,12vw,4.5rem)] text-[#efece6]"
                )}
                style={{
                  fontFamily:
                    slide.kind === "top-emoji" ? "inherit" : "var(--font-display)",
                }}
              >
                {slide.statPrimary}
              </div>
            )}

            {slide.statSecondary && (
              <div
                className="text-2xl sm:text-3xl font-black text-[#7d6bf2] tracking-tight break-words max-w-full"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {slide.statSecondary}
              </div>
            )}

            {participantsData && (
              <div className="w-full max-w-xs space-y-3 pt-2 text-left">
                {participantsData.slice(0, 2).map((p, idx) => (
                  <div key={p.name} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate max-w-[68%] text-base sm:text-lg font-extrabold text-white">
                        {p.name}
                      </span>
                      <span className={cn("font-mono text-sm", idx === 0 ? "text-[#53c619] font-bold" : "text-white/80 font-bold")}>
                        {p.percentage}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(6, p.percentage)}%`,
                          backgroundColor: idx === 0 ? "#53c619" : "#7d6bf2",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {Array.isArray(data.topEmojis) && data.topEmojis.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {(data.topEmojis as Array<{ emoji: string; count: number }>)
                  .slice(0, 5)
                  .map((e) => (
                    <div
                      key={e.emoji}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 font-mono text-xs text-white"
                    >
                      <span className="text-xl leading-none">{e.emoji}</span>
                      <span className="text-[#53c619] font-bold">{e.count}</span>
                    </div>
                  ))}
              </div>
            )}

            <div className="space-y-1.5 max-w-xs pt-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                {slide.headline}
              </h2>
              <p className="text-xs sm:text-sm text-[#efece6]/75 leading-relaxed">
                {slide.caption}
              </p>
            </div>
          </>
        )}
      </motion.div>

      <div className="relative z-10 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-white/45">
        <span>CHATWRAPPED</span>
        <span>@KOSHIK.AI</span>
      </div>
    </div>
  );
}
