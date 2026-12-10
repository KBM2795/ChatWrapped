"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { WrappedResult, WrappedSlide } from "@/types/chat";
import { StorySlideRenderer } from "./StorySlideRenderer";
import { cn } from "@/lib/utils";

interface StoryPlayerProps {
  wrapped: WrappedResult;
  onExit: () => void;
  onOpenDashboard: () => void;
  onShareSlide: (slide: WrappedSlide) => void;
}

const AUTO_ADVANCE_MS = 5500;

export function StoryPlayer({
  wrapped,
  onExit,
  onOpenDashboard,
  onShareSlide,
}: StoryPlayerProps) {
  const slides = wrapped.slides;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false); // Manual by default per spec
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const currentSlide = slides[currentIndex] ?? slides[0];

  // Background music playback lifecycle
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.38;
    if (!isMuted) {
      audio.play().catch(() => {
        // Browser may block autoplay until next user gesture
      });
    }
    return () => {
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    if (!isMuted && audio.paused) {
      audio.play().catch(() => {});
    }
  }, [isMuted]);

  const goNext = useCallback(() => {
    setProgress(0);
    setCurrentIndex((prev) => (prev < slides.length - 1 ? prev + 1 : prev));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setProgress(0);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, []);

  const replay = useCallback(() => {
    setProgress(0);
    setCurrentIndex(0);
  }, []);

  // Confetti on Awards slide (respecting reduced motion)
  useEffect(() => {
    if (!currentSlide) return;
    if (currentSlide.kind !== "awards" && currentSlide.kind !== "summary") {
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    try {
      confetti({
        particleCount: currentSlide.kind === "awards" ? 55 : 35,
        spread: 65,
        origin: { y: 0.65 },
        colors: ["#53c619", "#ffffff", "#ff2ef5", "#ffe600"],
      });
    } catch {
      // Ignore canvas errors in headless environments without full canvas
    }
  }, [currentSlide]);

  // Optional auto-progression timer
  useEffect(() => {
    if (!autoPlay || isPaused) {
      return;
    }
    if (currentIndex >= slides.length - 1) {
      setAutoPlay(false);
      return;
    }

    const start = performance.now();
    const interval = setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / AUTO_ADVANCE_MS) * 100);
      setProgress(pct);
      if (elapsed >= AUTO_ADVANCE_MS) {
        clearInterval(interval);
        goNext();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [autoPlay, isPaused, currentIndex, slides.length, goNext]);

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        e.preventDefault();
        if (autoPlay) setIsPaused((p) => !p);
        else goNext();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, onExit, autoPlay]);

  const handlePointerTap = (e: React.MouseEvent<HTMLDivElement>) => {
    // Ensure background audio starts if browser held autoplay until first tap
    const audio = audioRef.current;
    if (audio && !isMuted && audio.paused) {
      audio.play().catch(() => {});
    }
    // Avoid hijacking clicks on top/bottom controls
    if ((e.target as HTMLElement).closest("button")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.35) goPrev();
    else goNext();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050506] flex flex-col items-center justify-center sm:p-4"
      role="dialog"
      aria-label="ChatWrapped Story Player"
    >
      <audio
        ref={audioRef}
        src="/studiokolomna-hip-hop-beat-636581.mp3"
        loop
        preload="auto"
        playsInline
      />
      {/* Desktop ambient glow behind phone frame */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute w-[500px] h-[500px] rounded-full bg-[#53c619]/10 blur-[120px] pointer-events-none"
      />

      <div className="relative flex items-center gap-4 w-full h-dvh sm:h-auto sm:max-h-[860px] justify-center">
        {/* Desktop left arrow */}
        <button
          type="button"
          onClick={goPrev}
          disabled={currentIndex === 0}
          aria-label="Previous slide"
          className="hidden md:flex w-11 h-11 rounded-full bg-white/10 hover:bg-[#53c619] hover:text-[#18181a] text-white items-center justify-center transition disabled:opacity-25 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* 9:16 Story Stage */}
        <div
          onClick={handlePointerTap}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative w-full h-dvh sm:w-[410px] sm:h-[730px] sm:aspect-[9/16] sm:rounded-3xl overflow-hidden sm:border sm:border-white/20 shadow-2xl bg-[#18181a]"
        >
          {/* Top Story Progress Bars + Controls */}
          <div className="absolute inset-x-0 top-0 z-30 pt-safe px-3 pb-2 bg-gradient-to-b from-black/75 to-transparent">
            <div className="flex items-center gap-1 mb-2.5">
              {slides.map((s, idx) => {
                const fill =
                  idx < currentIndex
                    ? 100
                    : idx === currentIndex
                    ? autoPlay
                      ? progress
                      : 100
                    : 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Jump to slide ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setProgress(0);
                      setCurrentIndex(idx);
                    }}
                    className="flex-1 h-1.5 bg-white/25 overflow-hidden rounded-full cursor-pointer"
                  >
                    <div
                      className={cn(
                        "h-full transition-all duration-100",
                        idx <= currentIndex ? "bg-[#53c619]" : "bg-transparent"
                      )}
                      style={{ width: `${fill}%` }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!autoPlay) {
                      setAutoPlay(true);
                      setIsPaused(false);
                    } else {
                      setIsPaused((p) => !p);
                    }
                  }}
                  aria-label={
                    autoPlay && !isPaused ? "Pause auto-advance" : "Auto-play story"
                  }
                  className="h-8 px-2.5 rounded-full bg-black/60 border border-white/20 text-white text-[11px] font-mono flex items-center gap-1.5 hover:border-[#53c619] cursor-pointer"
                >
                  {autoPlay && !isPaused ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-[#53c619]" />
                      <span>PAUSE</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#53c619]" />
                      <span>AUTO</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    replay();
                  }}
                  aria-label="Replay story"
                  className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:border-[#53c619] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMuted((m) => !m);
                  }}
                  aria-label={isMuted ? "Unmute background music" : "Mute background music"}
                  className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:border-[#53c619] cursor-pointer"
                  title={isMuted ? "Unmute beat" : "Mute beat"}
                >
                  {isMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-white/60" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#53c619]" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (currentSlide) onShareSlide(currentSlide);
                  }}
                  aria-label="Share or download this card"
                  className="h-8 px-2.5 rounded-full bg-[#53c619] text-[#18181a] text-[11px] font-mono font-bold flex items-center gap-1 hover:bg-[#62d627] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>CARD</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDashboard();
                  }}
                  aria-label="Open detailed analytics"
                  className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:border-[#53c619] cursor-pointer"
                  title="Detailed Analytics"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onExit();
                  }}
                  aria-label="Exit story"
                  className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:border-red-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Slide */}
          {currentSlide && <StorySlideRenderer slide={currentSlide} />}

          {/* Bottom quick actions on final slide */}
          {isLastSlide && (
            <div className="absolute inset-x-3 sm:inset-x-4 bottom-8 z-30 pb-safe flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (currentSlide) onShareSlide(currentSlide);
                }}
                className="flex-1 h-10 rounded-full bg-[#53c619] text-[#18181a] font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Share / Download Video
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDashboard();
                }}
                className="h-10 px-3.5 sm:px-4 rounded-full bg-black/90 border border-white/30 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <BarChart3 className="w-4 h-4 text-[#53c619]" />
                Stats
              </button>
            </div>
          )}
        </div>

        {/* Desktop right arrow */}
        <button
          type="button"
          onClick={goNext}
          disabled={isLastSlide}
          aria-label="Next slide"
          className="hidden md:flex w-11 h-11 rounded-full bg-white/10 hover:bg-[#53c619] hover:text-[#18181a] text-white items-center justify-center transition disabled:opacity-25 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Subtle desktop hint */}
      <div className="hidden sm:flex items-center gap-4 mt-3 text-xs font-mono text-white/55">
        <span>
          SLIDE {currentIndex + 1} / {slides.length}
        </span>
        <span>•</span>
        <span>TAP SIDES OR USE ← → KEYS</span>
        <span>•</span>
        <span>ESC TO EXIT</span>
      </div>
    </div>
  );
}
