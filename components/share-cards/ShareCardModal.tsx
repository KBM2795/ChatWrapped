"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Link2,
  X,
} from "lucide-react";
import type { WrappedResult, WrappedSlide } from "@/types/chat";
import { renderSlideToCanvasDataUrl } from "@/lib/image-export/canvas-renderer";
import { renderWrappedSlideshowVideo } from "@/lib/video-export/slideshow-renderer";
import { Button } from "@/components/ui/button";

interface ShareCardModalProps {
  slide: WrappedSlide;
  wrapped: WrappedResult;
  onClose: () => void;
}

export function ShareCardModal({ wrapped, onClose }: ShareCardModalProps) {
  // Always target the final summary slide for Instagram Story PNG export
  const summarySlide =
    wrapped.slides[wrapped.slides.length - 1] ?? wrapped.slides[0];

  const [hideNames, setHideNames] = useState(false);
  const [includeYear, setIncludeYear] = useState(true);
  const [includeCaption, setIncludeCaption] = useState(true);

  const [linkCopied, setLinkCopied] = useState(false);
  const [summaryPreviewUrl, setSummaryPreviewUrl] = useState<string | null>(
    null
  );
  const [renderingSummary, setRenderingSummary] = useState(true);

  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoStatus, setVideoStatus] = useState("");
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoExt, setVideoExt] = useState<"mp4" | "webm">("mp4");
  const [exportError, setExportError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRenderingSummary(true);
    renderSlideToCanvasDataUrl(summarySlide, wrapped, {
      format: "story",
      hideNames,
      includeYear,
      includeCaption,
    })
      .then(({ dataUrl }) => {
        if (!cancelled) {
          setSummaryPreviewUrl(dataUrl);
          setRenderingSummary(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRenderingSummary(false);
      });

    return () => {
      cancelled = true;
    };
  }, [summarySlide, wrapped, hideNames, includeYear, includeCaption]);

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

  const handleDownloadSummaryImage = () => {
    if (!summaryPreviewUrl) return;
    const link = document.createElement("a");
    link.href = summaryPreviewUrl;
    link.download = `chatwrapped-${wrapped.yearLabel.replace(/\s+/g, "-")}-story.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSlideshowVideo = async () => {
    if (isExportingVideo) return;
    setExportError(null);
    setIsExportingVideo(true);
    setVideoProgress(2);
    setVideoStatus("Preparing slideshow…");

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
          setVideoProgress(pct);
          setVideoStatus(label);
        },
        signal: controller.signal,
      });

      setVideoBlob(result.blob);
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
      setIsExportingVideo(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-label="Share or download ChatWrapped"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-[#111114] border-2 border-[#18181a] rounded-2xl shadow-2xl my-auto text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <div className="text-xs font-mono uppercase text-[#53c619]">
              SHARE &amp; EXPORT // 100% LOCAL
            </div>
            <h3 className="text-lg font-bold text-white">
              Share or Download Your Wrapped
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
          {/* Privacy controls */}
          <div className="p-3.5 rounded-xl bg-black/50 border border-white/15 space-y-2 text-sm">
            <label className="flex items-center justify-between text-white cursor-pointer">
              <span className="flex items-center gap-2">
                {hideNames ? (
                  <EyeOff className="w-4 h-4 text-[#53c619]" />
                ) : (
                  <Eye className="w-4 h-4 text-white/60" />
                )}
                Hide names &amp; phone numbers in exports
              </span>
              <input
                type="checkbox"
                checked={hideNames}
                onChange={(e) => setHideNames(e.target.checked)}
                disabled={isExportingVideo}
                className="accent-[#53c619] w-4 h-4"
              />
            </label>

            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/75">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeYear}
                  onChange={(e) => setIncludeYear(e.target.checked)}
                  disabled={isExportingVideo}
                  className="accent-[#53c619] w-3.5 h-3.5"
                />
                Include year ({wrapped.yearLabel})
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCaption}
                  onChange={(e) => setIncludeCaption(e.target.checked)}
                  disabled={isExportingVideo}
                  className="accent-[#53c619] w-3.5 h-3.5"
                />
                Include captions
              </label>
            </div>
          </div>

          {/* Option 1: Share Website Link */}
          <div className="p-4 rounded-xl bg-black/50 border border-white/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Link2 className="w-4 h-4 text-[#53c619]" />
                <span>Share Website Link</span>
              </div>
              <span className="text-[10px] font-mono uppercase text-white/55">
                NO CHAT DATA IN URL
              </span>
            </div>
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

          {/* Option 2: Download Last Summary Image for Instagram Story */}
          <div className="p-4 rounded-xl bg-black/50 border border-white/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <ImageIcon className="w-4 h-4 text-[#53c619]" />
                <span>Download Summary Image (Instagram Story)</span>
              </div>
              <span className="text-[10px] font-mono uppercase text-white/55">
                1080 × 1920 PNG
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-28 h-48 rounded-lg bg-black border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                {renderingSummary || !summaryPreviewUrl ? (
                  <span className="text-[10px] font-mono text-white/50">
                    Rendering…
                  </span>
                ) : (
                  <img
                    src={summaryPreviewUrl}
                    alt="Summary story card preview"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              <div className="flex-1 space-y-2.5 w-full">
                <p className="text-xs text-white/70">
                  Save your final Wrapped summary card as a crisp 9:16 PNG ready for Instagram Stories.
                </p>
                <Button
                  type="button"
                  variant="acid"
                  className="w-full"
                  onClick={handleDownloadSummaryImage}
                  disabled={renderingSummary || !summaryPreviewUrl}
                >
                  <Download className="w-4 h-4" />
                  Download Summary PNG
                </Button>
              </div>
            </div>
          </div>

          {/* Option 3: Download Slideshow Video with Song */}
          <div className="p-4 rounded-xl bg-black/50 border border-[#53c619]/40 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Film className="w-4 h-4 text-[#53c619]" />
                <span>Download Slideshow Video (with Song)</span>
              </div>
              <span className="text-[10px] font-mono uppercase bg-[#53c619] text-[#18181a] px-2 py-0.5 font-bold">
                9:16 + BEAT
              </span>
            </div>

            {isExportingVideo ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#53c619]">
                  <span>{videoStatus}</span>
                  <span>{videoProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#53c619] transition-all duration-150"
                    style={{ width: `${Math.max(5, videoProgress)}%` }}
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
                variant="outline"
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

            {videoUrl && !isExportingVideo && (
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#53c619]">
                    Video ready ({videoExt.toUpperCase()})
                  </span>
                  {videoBlob && typeof navigator !== "undefined" && "share" in navigator && (
                    <button
                      type="button"
                      onClick={() => {
                        const file = new File(
                          [videoBlob],
                          `chatwrapped-${wrapped.yearLabel.replace(/\s+/g, "-")}.${videoExt}`,
                          { type: videoExt === "mp4" ? "video/mp4" : "video/webm" }
                        );
                        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                          navigator.share({ files: [file], title: "My ChatWrapped" }).catch(() => {});
                        }
                      }}
                      className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#53c619] text-[#18181a] cursor-pointer"
                    >
                      Share Video
                    </button>
                  )}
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
