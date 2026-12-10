"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function CircularStampBadge({
  text = "CHATWRAPPED • @KOSHIK.AI • ",
  variant = "acid",
  className,
}: {
  text?: string;
  variant?: "acid" | "ring";
  className?: string;
}) {
  const id = React.useId().replace(/:/g, "");
  const isAcid = variant === "acid";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center rounded-full select-none pointer-events-none",
        isAcid ? "w-16 h-16 bg-[#18f24a] text-[#0b0b0c] shadow-[0_0_24px_rgba(24,242,74,0.35)]" : "w-16 h-16 text-white/85",
        className
      )}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full animate-spin-slow">
        <defs>
          <path
            id={`circle-${id}`}
            d="M 50, 50 m -35, 0 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0"
          />
        </defs>
        <text
          fill="currentColor"
          fontSize="10.2"
          fontWeight="800"
          letterSpacing="1.8"
          className="font-mono uppercase"
        >
          <textPath href={`#circle-${id}`}>{text}</textPath>
        </text>
      </svg>
      <div
        className={cn(
          "absolute w-2.5 h-2.5 rounded-full",
          isAcid ? "bg-[#0b0b0c]" : "border border-white/60"
        )}
      />
    </div>
  );
}

export function StackedKineticBackdrop({
  word,
  rows = 5,
  color = "rgba(255,255,255,0.92)",
  className,
}: {
  word: string;
  rows?: number;
  color?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none select-none overflow-hidden flex flex-col justify-start leading-[0.82] tracking-[-0.04em] uppercase",
        className
      )}
      style={{
        fontFamily: "var(--font-display)",
        color,
      }}
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="whitespace-nowrap text-[clamp(2.4rem,9vw,3.6rem)] font-black"
        >
          {word} {word}
        </div>
      ))}
    </div>
  );
}

export function TornEdgeDivider({
  fill = "#0b0b0c",
  flip = false,
  className,
}: {
  fill?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 32"
      preserveAspectRatio="none"
      className={cn("w-full h-6 pointer-events-none block", flip && "rotate-180", className)}
    >
      <path
        d="M0,18 L14,10 L29,21 L44,8 L60,19 L78,7 L95,22 L114,9 L132,20 L150,6 L169,21 L188,11 L208,24 L228,8 L248,19 L268,6 L289,22 L310,10 L332,21 L354,7 L376,19 L400,12 L400,32 L0,32 Z"
        fill={fill}
      />
    </svg>
  );
}

export function PlusRegistrationMarks({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none select-none font-mono text-xs tracking-widest opacity-80 flex items-center gap-1.5",
        className
      )}
    >
      <span>+</span>
      <span>+</span>
    </div>
  );
}
