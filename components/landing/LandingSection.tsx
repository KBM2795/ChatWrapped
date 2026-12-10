"use client";

import React from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Lock,
  Sparkles,
  Users,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExportInstructions } from "@/components/onboarding/ExportInstructions";

interface LandingSectionProps {
  onStartClick: () => void;
  onTryDemo: (mode: "individual" | "group") => void;
}

const PREVIEW_CARDS = [
  {
    kicker: "FICTIONAL // TOTAL",
    stat: "12,482",
    title: "Messages exchanged",
    highlight: "287 active days across your year",
    accent: "#7d6bf2",
    style: "bg-[#18181a] text-[#efece6] border-[#18181a]",
    subText: "text-[#efece6]/70",
    badgeClass: "bg-[#7d6bf2] text-[#18181a]",
  },
  {
    kicker: "FICTIONAL // SPEED",
    stat: "42s",
    title: "Your fastest replier",
    highlight: "84% of replies sent under 5 mins",
    accent: "#53c619",
    style: "bg-[#18181a] text-[#efece6] border-[#18181a]",
    subText: "text-[#efece6]/70",
    badgeClass: "bg-[#53c619] text-[#18181a]",
  },
  {
    kicker: "FICTIONAL // VOCAB",
    stat: "BHAI",
    title: "Your most used word",
    highlight: "Used 1,104 times in late-night chats",
    accent: "#18181a",
    style: "bg-[#f7f5f0] text-[#18181a] border-[#18181a]",
    subText: "text-[#18181a]/75",
    badgeClass: "bg-[#18181a] text-[#efece6]",
  },
  {
    kicker: "FICTIONAL // GROUP",
    stat: "SILENT",
    title: "The group's quietest member",
    highlight: "Reads every meme, replies once a week",
    accent: "#e33519",
    style: "bg-[#f7f5f0] text-[#18181a] border-[#18181a]",
    subText: "text-[#18181a]/75",
    badgeClass: "bg-[#e33519] text-white",
  },
];

export function LandingSection({
  onStartClick,
  onTryDemo,
}: LandingSectionProps) {
  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Hero Section on warm cream #efece6 canvas */}
      <section className="relative pt-4 sm:pt-8">
        <div className="grid lg:grid-cols-[1.18fr_0.82fr] gap-10 items-center">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#53c619] text-[#18181a] border-2 border-[#18181a] font-mono text-xs font-bold uppercase shadow-[3px_3px_0_#18181a]">
                <Lock className="w-3.5 h-3.5" />
                100% Browser-Only Privacy
              </span>
              <span className="font-mono text-xs font-bold text-[#18181a]/70 uppercase">
                Individual + Group Chats
              </span>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="text-[clamp(2.15rem,9.5vw,4.5rem)] font-black uppercase leading-[0.94] tracking-tight text-[#18181a]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Your WhatsApp.{" "}
              <span className="inline-block bg-[#18181a] text-[#53c619] px-3 py-1 mt-1">
                Wrapped.
              </span>
            </motion.h1>

            <p className="text-base sm:text-lg text-[#18181a]/80 max-w-xl leading-relaxed font-medium">
              Find out who texts first, who replies late, who never stops talking and what your conversations say about your year.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Button
                size="lg"
                variant="acid"
                className="w-full sm:w-auto"
                onClick={onStartClick}
              >
                Create My Wrapped
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => onTryDemo("individual")}
              >
                <Sparkles className="w-4 h-4" />
                Try Demo
              </Button>
              <button
                type="button"
                onClick={() => onTryDemo("group")}
                className="text-xs font-mono font-bold uppercase text-[#18181a]/80 hover:text-[#18181a] underline underline-offset-4 px-2 py-2 cursor-pointer inline-flex items-center justify-center sm:justify-start gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                Try Group Demo (Fictional)
              </button>
            </div>

            {/* Prominent Privacy Indicator */}
            <div className="inline-block bg-[#18181a] text-[#efece6] px-4 py-2.5 rounded-xl border-2 border-[#18181a] shadow-[4px_4px_0_#53c619]">
              <p className="text-xs sm:text-sm font-mono font-bold">
                Your chats never leave your device. No uploads. No accounts. No chat storage.
              </p>
            </div>
          </div>

          {/* Right: Op-Art Concentric Rings + Crimson 2026 Hero Preview Card */}
          <div className="relative flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[300px] sm:max-w-[335px] aspect-[9/14] rounded-3xl bg-[#efece6] text-[#18181a] border-2 border-[#18181a] flex flex-col justify-between shadow-[8px_8px_0_#18181a] sm:shadow-[12px_12px_0_#18181a] overflow-hidden">
              {/* Top concentric op-art rings */}
              <div className="relative flex-1 flex flex-col items-center justify-between p-5 overflow-hidden">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 380"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {[210, 175, 140, 105, 70, 38].map((r, i) => (
                    <circle
                      key={r}
                      cx="160"
                      cy="80"
                      r={r}
                      fill="none"
                      stroke="#18181a"
                      strokeWidth={i % 2 === 0 ? "18" : "15"}
                    />
                  ))}
                  {[210, 175, 140, 105, 70, 38].map((r, i) => (
                    <circle
                      key={`b-${r}`}
                      cx="160"
                      cy="340"
                      r={r}
                      fill="none"
                      stroke="#18181a"
                      strokeWidth={i % 2 === 0 ? "18" : "15"}
                    />
                  ))}
                </svg>

                <img
                  src="/icon.jpg"
                  alt="ChatWrapped"
                  className="relative z-10 w-8 h-8 rounded-full object-cover ring-2 ring-[#18181a]"
                />

                <div
                  className="relative z-10 text-6xl font-black text-[#e33519] tracking-tighter leading-none drop-shadow-[0_3px_0_rgba(24,24,26,0.18)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  2026
                </div>

                <span className="relative z-10 px-3 py-1 rounded-full bg-[#18181a] text-[#efece6] text-[10px] font-mono font-bold uppercase tracking-widest">
                  DEMO PREVIEW
                </span>
              </div>

              {/* Matte charcoal bottom band */}
              <div className="relative z-10 bg-[#18181a] text-[#efece6] px-5 py-5 text-center space-y-1.5">
                <div className="text-sm font-extrabold">
                  24,862 messages exchanged
                </div>
                <div className="text-[11px] font-mono text-[#53c619]">
                  1-on-1 &amp; Group • English + Hinglish
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fictional Preview Cards Grid */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="inline-block text-xs font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#53c619] text-[#18181a] border border-[#18181a]">
              FICTIONAL EXAMPLES
            </span>
            <h2
              className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#18181a] mt-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Inside your Wrapped story
            </h2>
          </div>
          <span className="text-xs font-mono font-bold text-[#18181a]/60">
            All stats below are illustrative demo examples
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PREVIEW_CARDS.map((card) => (
            <div
              key={card.title}
              className={`relative p-5 rounded-2xl border-2 flex flex-col justify-between gap-4 overflow-hidden shadow-[6px_6px_0_#18181a] ${card.style}`}
            >
              <div className="space-y-3">
                <span
                  className={`inline-block text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full ${card.badgeClass}`}
                >
                  {card.kicker}
                </span>
                <div
                  className="text-4xl font-black leading-none"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: card.accent,
                  }}
                >
                  {card.stat}
                </div>
                <div className="font-bold text-lg leading-snug">
                  {card.title}
                </div>
              </div>
              <p className={`text-xs font-medium ${card.subText}`}>
                {card.highlight}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Simple 3-stage explanation */}
      <section className="grid md:grid-cols-3 gap-5">
        {[
          {
            num: "01",
            title: "Export your WhatsApp chat",
            desc: "Open any individual or group chat on Android or iPhone and tap Export Chat → Without Media.",
            icon: MessageSquare,
            badge: "bg-[#18181a] text-[#53c619]",
          },
          {
            num: "02",
            title: "Select the file locally",
            desc: "Drop your .txt or .zip right into ChatWrapped. Everything runs inside a local browser Web Worker.",
            icon: Lock,
            badge: "bg-[#7d6bf2] text-white",
          },
          {
            num: "03",
            title: "Discover your Wrapped",
            desc: "Swipe through your animated 9:16 story, unlock awards, and download a slideshow video with music.",
            icon: Sparkles,
            badge: "bg-[#e33519] text-white",
          },
        ].map(({ num, title, desc, icon: Icon, badge }) => (
          <div
            key={num}
            className="p-6 rounded-2xl border-2 border-[#18181a] bg-[#f7f5f0] space-y-3 shadow-[6px_6px_0_#18181a]"
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-2xl font-black px-3 py-0.5 rounded-lg ${badge}`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {num}
              </span>
              <Icon className="w-5 h-5 text-[#18181a]/70" />
            </div>
            <h3 className="text-lg font-bold text-[#18181a]">{title}</h3>
            <p className="text-sm text-[#18181a]/75 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* Expandable instructions */}
      <ExportInstructions />
    </div>
  );
}
