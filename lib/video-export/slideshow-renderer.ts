import { renderSlideToCanvas } from "@/lib/image-export/canvas-renderer";
import type { WrappedResult } from "@/types/chat";

export interface SlideshowVideoOptions {
  hideNames: boolean;
  includeYear: boolean;
  includeCaption: boolean;
  secondsPerSlide?: number;
  audioUrl?: string;
  onProgress?: (percent: number, label: string) => void;
  signal?: AbortSignal;
}

export interface SlideshowVideoResult {
  blob: Blob;
  url: string;
  extension: "mp4" | "webm";
  mimeType: string;
}

function pickSupportedVideoMime(): {
  mimeType: string;
  extension: "mp4" | "webm";
} {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }

  const candidates: Array<{ mimeType: string; extension: "mp4" | "webm" }> = [
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "video/webm", extension: "webm" };
}

export async function renderWrappedSlideshowVideo(
  wrapped: WrappedResult,
  options: SlideshowVideoOptions
): Promise<SlideshowVideoResult> {
  const {
    hideNames,
    includeYear,
    includeCaption,
    secondsPerSlide = 2.6,
    audioUrl = "/studiokolomna-hip-hop-beat-636581.mp3",
    onProgress,
    signal,
  } = options;

  const VIDEO_W = 720;
  const VIDEO_H = 1280;
  const slides = wrapped.slides;

  if (slides.length === 0) {
    throw new Error("No slides available to render.");
  }

  onProgress?.(5, "Rendering slides…");

  // 1. Pre-render all slides onto offscreen 720x1280 canvases
  const slideCanvases: HTMLCanvasElement[] = [];
  for (let i = 0; i < slides.length; i++) {
    if (signal?.aborted) throw new Error("Cancelled");
    const c = await renderSlideToCanvas(
      slides[i],
      wrapped,
      {
        format: "story",
        hideNames,
        includeYear,
        includeCaption,
      },
      { width: VIDEO_W, height: VIDEO_H }
    );
    slideCanvases.push(c);
    onProgress?.(
      5 + Math.round(((i + 1) / slides.length) * 25),
      `Prepared slide ${i + 1} of ${slides.length}…`
    );
  }

  if (signal?.aborted) throw new Error("Cancelled");

  // 2. Setup stage canvas
  const stage = document.createElement("canvas");
  stage.width = VIDEO_W;
  stage.height = VIDEO_H;
  const ctx = stage.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  // 3. Setup audio track from local MP3 via AudioContext
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  const tracks: MediaStreamTrack[] = [];

  const videoStream = stage.captureStream(30);
  tracks.push(...videoStream.getVideoTracks());

  try {
    onProgress?.(32, "Loading background beat…");
    const resp = await fetch(audioUrl);
    if (resp.ok) {
      const arrayBuf = await resp.arrayBuffer();
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtx = new AudioContextCtor();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      const decoded = await audioCtx.decodeAudioData(arrayBuf);
      const dest = audioCtx.createMediaStreamDestination();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.55;

      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = decoded;
      audioSource.loop = true;
      audioSource.connect(gain);
      gain.connect(dest);
      tracks.push(...dest.stream.getAudioTracks());
    }
  } catch {
    // Proceed with video-only if AudioContext is blocked
  }

  if (signal?.aborted) {
    audioCtx?.close().catch(() => {});
    throw new Error("Cancelled");
  }

  const combinedStream = new MediaStream(tracks);
  const { mimeType, extension } = pickSupportedVideoMime();

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 5_000_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error("Failed while recording slideshow video."));
    };
  });

  const drawProgressBars = (activeIdx: number, slideElapsed: number, slideDurationMs: number) => {
    const barPad = 24;
    const gap = 6;
    const barW =
      (VIDEO_W - barPad * 2 - gap * (slides.length - 1)) / slides.length;
    const barY = 22;
    for (let i = 0; i < slides.length; i++) {
      const x = barPad + i * (barW + gap);
      ctx.fillStyle = "rgba(128,128,128,0.4)";
      ctx.fillRect(x, barY, barW, 5);
      const fill =
        i < activeIdx ? 1 : i === activeIdx ? Math.min(1, slideElapsed / slideDurationMs) : 0;
      if (fill > 0) {
        ctx.fillStyle = "#53c619";
        ctx.fillRect(x, barY, barW * fill, 5);
      }
    }
  };

  // Paint initial frame before starting recorder
  ctx.drawImage(slideCanvases[0], 0, 0);
  drawProgressBars(0, 0, secondsPerSlide * 1000);

  recorder.start(500);
  if (audioSource) {
    audioSource.start(0);
  }

  const slideDurationMs = secondsPerSlide * 1000;
  const totalDurationMs = slideDurationMs * slides.length;
  const transitionMs = 280;
  const startTime = performance.now();

  await new Promise<void>((resolve, reject) => {
    const timer = setInterval(() => {
      if (signal?.aborted) {
        clearInterval(timer);
        reject(new Error("Cancelled"));
        return;
      }

      const elapsed = performance.now() - startTime;
      if (elapsed >= totalDurationMs) {
        clearInterval(timer);
        ctx.globalAlpha = 1;
        ctx.drawImage(slideCanvases[slides.length - 1], 0, 0);
        drawProgressBars(slides.length - 1, slideDurationMs, slideDurationMs);
        onProgress?.(98, "Finalizing video…");
        resolve();
        return;
      }

      const idx = Math.min(
        slides.length - 1,
        Math.floor(elapsed / slideDurationMs)
      );
      const slideElapsed = elapsed - idx * slideDurationMs;

      // Opaque draw without clearRect to eliminate flicker/glitches
      if (idx > 0 && slideElapsed < transitionMs) {
        const t = slideElapsed / transitionMs;
        ctx.globalAlpha = 1;
        ctx.drawImage(slideCanvases[idx - 1], 0, 0);
        ctx.globalAlpha = t;
        ctx.drawImage(slideCanvases[idx], 0, 0);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 1;
        ctx.drawImage(slideCanvases[idx], 0, 0);
      }

      drawProgressBars(idx, slideElapsed, slideDurationMs);

      const pct = 35 + Math.round((elapsed / totalDurationMs) * 62);
      onProgress?.(pct, `Recording slide ${idx + 1} of ${slides.length}…`);
    }, 33);
  }).finally(() => {
    try {
      audioSource?.stop();
    } catch {
      // Ignore if already stopped
    }
    audioCtx?.close().catch(() => {});
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
  });

  const blob = await stopPromise;
  const url = URL.createObjectURL(blob);

  onProgress?.(100, "Video ready!");
  return { blob, url, extension, mimeType };
}
