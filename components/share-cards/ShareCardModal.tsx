"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Eye, EyeOff, Film, Link2, X } from "lucide-react";
import type { WrappedResult, WrappedSlide } from "@/types/chat";
import { renderWrappedSlideshowVideo } from "@/lib/video-export/slideshow-renderer";
import { Button } from "@/components/ui/button";

interface ShareCardModalProps {
  slide: WrappedSlide;
  wrapped: WrappedResult;
  onClose: () => void;
}

export function ShareCardModal({
  wrapped,
  onClose,
}: ShareCardModalProps) {
  // Privacy default: hide names & phone numbers by default in exported video
  const [hideNames, setHideNames] = useState(true);
  const [includeYear, setIncludeYear] = useState(true);
  const [includeCaption, setIncludeCaption] = useState(true);

  const [linkCopied, setLinkCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoExt, setVideoExt] = useState<"mp4" | "webm">("webm");
  const [exportError, setExportError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const handleShareWebsiteLink = async () => {
    const url =
      typeof window !== "undefined" &&
      window.location.origin &&
      !window.location.origin.startsWith("file:")
        ? window.location.origin
        : "https://wrapped.koshik.app";

    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: "ChatWrapped — Your WhatsApp. Wrapped.",
          text: "Turn your WhatsApp chats into a private, browser-only Wrapped story.",
          url,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      setLinkCopied(false);
    }
  };

  const handleDownloadSlideshowVideo = async () => {
    if (isExporting) return;
    setExportError(null);
    setIsExporting(true);
    setProgress(2);
    setStatusLabel("Preparing slideshow…");

    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await renderWrappedSlideshowVideo(wrapped, {
        hideNames,
        includeYear,
        includeCaption,
        onProgress: (pct, label) => {
          setProgress(pct);
          setStatusLabel(label);
        },
        signal: controller.signal,
      });

      setVideoUrl(result.url);
      setVideoExt(result.extension);

      const link = document.createElement("a");
      link.href = result.url;
      link.download = `chatwrapped-${wrapped.yearLabel.replace(/\s+/g, "-")}.${result.extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      if ((err as Error)?.message !== "Cancelled") {
        setExportError(
          err instanceof Error
            ? err.message
            : "Could not render slideshow video in this browser."
        );
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-label="Share or download ChatWrapped"
    >
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto bg-[#111114] border-2 border-[#18181a] rounded-2xl shadow-2xl my-auto text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <div className="text-xs font-mono uppercase text-[#53c619]">
              SHARE &amp; EXPORT // 100% LOCAL
            </div>
            <h3 className="text-lg font-bold text-white">
              Share ChatWrapped
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              onClose();
            }}
            aria-label="Close share modal"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Option 1: Share Website Link */}
          <div className="p-4 rounded-xl bg-black/50 border border-white/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Link2 className="w-4 h-4 text-[#53c619]" />
                <span>1. Share Website Link</span>
              </div>
              <span className="text-[10px] font-mono uppercase text-white/55">
                ZERO CHAT DATA IN URL
              </span>
            </div>
            <p className="text-xs text-white/70">
              Invite friends to generate their own ChatWrapped privately on their device.
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleShareWebsiteLink}
            >
              {linkCopied ? (
                <>
                  <Check className="w-4 h-4 text-[#53c619]" />
                  Website Link Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Share Website Link
                </>
              )}
            </Button>
          </div>

          {/* Option 2: Download Slideshow Video with Song */}
          <div className="p-4 rounded-xl bg-black/50 border border-[#53c619]/40 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Film className="w-4 h-4 text-[#53c619]" />
                <span>2. Download Slideshow Video (with Song)</span>
              </div>
              <span className="text-[10px] font-mono uppercase bg-[#53c619] text-[#18181a] px-2 py-0.5 font-bold">
                9:16 + BEAT
              </span>
            </div>

            <div className="space-y-2 text-sm">
              <label className="flex items-center justify-between text-white cursor-pointer">
                <span className="flex items-center gap-2">
                  {hideNames ? (
                    <EyeOff className="w-4 h-4 text-[#53c619]" />
                  ) : (
                    <Eye className="w-4 h-4 text-white/60" />
                  )}
                  Hide names &amp; phone numbers
                </span>
                <input
                  type="checkbox"
                  checked={hideNames}
                  onChange={(e) => setHideNames(e.target.checked)}
                  disabled={isExporting}
                  className="accent-[#53c619] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-white/85 cursor-pointer">
                <span>Include year badge ({wrapped.yearLabel})</span>
                <input
                  type="checkbox"
                  checked={includeYear}
                  onChange={(e) => setIncludeYear(e.target.checked)}
                  disabled={isExporting}
                  className="accent-[#53c619] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-white/85 cursor-pointer">
                <span>Include highlight captions</span>
                <input
                  type="checkbox"
                  checked={includeCaption}
                  onChange={(e) => setIncludeCaption(e.target.checked)}
                  disabled={isExporting}
                  className="accent-[#53c619] w-4 h-4"
                />
              </label>
            </div>

            {isExporting ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#53c619]">
                  <span>{statusLabel}</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#53c619] transition-all duration-150"
                    style={{ width: `${Math.max(5, progress)}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="text-xs font-mono text-red-400 hover:underline cursor-pointer"
                >
                  Cancel video render
                </button>
              </div>
            ) : (
              <Button
                type="button"
                variant="acid"
                className="w-full"
                onClick={handleDownloadSlideshowVideo}
              >
                <Download className="w-4 h-4" />
                Download Slideshow Video with Song
              </Button>
            )}

            {exportError && (
              <p className="text-xs text-red-300 font-mono">{exportError}</p>
            )}

            {videoUrl && !isExporting && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-xs font-mono text-[#53c619]">
                  Video ready ({videoExt.toUpperCase()}) — preview or save again:
                </div>
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  className="w-full max-h-64 rounded-lg bg-black border border-white/15"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
