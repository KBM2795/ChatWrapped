import { ArrayBufferTarget, Muxer } from "mp4-muxer";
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

const VIDEO_W = 720;
const VIDEO_H = 1280;
const FPS = 30;

function drawProgressBars(
  ctx: CanvasRenderingContext2D,
  totalSlides: number,
  activeIdx: number,
  slideElapsedMs: number,
  slideDurationMs: number
) {
  const barPad = 24;
  const gap = 6;
  const barW =
    (VIDEO_W - barPad * 2 - gap * (totalSlides - 1)) / totalSlides;
  const barY = 22;
  for (let i = 0; i < totalSlides; i++) {
    const x = barPad + i * (barW + gap);
    ctx.fillStyle = "rgba(128,128,128,0.4)";
    ctx.fillRect(x, barY, barW, 5);
    const fill =
      i < activeIdx
        ? 1
        : i === activeIdx
        ? Math.min(1, slideElapsedMs / slideDurationMs)
        : 0;
    if (fill > 0) {
      ctx.fillStyle = "#53c619";
      ctx.fillRect(x, barY, barW * fill, 5);
    }
  }
}

function paintCompositeFrame(
  ctx: CanvasRenderingContext2D,
  slideCanvases: HTMLCanvasElement[],
  elapsedMs: number,
  slideDurationMs: number
) {
  const totalSlides = slideCanvases.length;
  const idx = Math.min(totalSlides - 1, Math.floor(elapsedMs / slideDurationMs));
  const slideElapsed = elapsedMs - idx * slideDurationMs;
  const transitionMs = 260;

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

  drawProgressBars(ctx, totalSlides, idx, slideElapsed, slideDurationMs);
  return idx;
}

async function decodeLocalAudio(
  audioUrl: string
): Promise<AudioBuffer | null> {
  try {
    const resp = await fetch(audioUrl);
    if (!resp.ok) return null;
    const buf = await resp.arrayBuffer();
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioContextCtor();
    try {
      return await ctx.decodeAudioData(buf);
    } finally {
      ctx.close().catch(() => {});
    }
  } catch {
    return null;
  }
}

async function pickSupportedH264Codec(): Promise<string | null> {
  if (typeof VideoEncoder === "undefined") return null;
  const codecs = ["avc1.420028", "avc1.4d0028", "avc1.640028", "avc1.42001f"];
  for (const codec of codecs) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width: VIDEO_W,
        height: VIDEO_H,
        bitrate: 4_500_000,
        framerate: FPS,
      });
      if (support.supported) return codec;
    } catch {
      // Try next codec
    }
  }
  return null;
}

async function renderViaWebCodecsMp4(
  slideCanvases: HTMLCanvasElement[],
  audioUrl: string,
  secondsPerSlide: number,
  onProgress?: (percent: number, label: string) => void,
  signal?: AbortSignal
): Promise<SlideshowVideoResult | null> {
  const videoCodec = await pickSupportedH264Codec();
  if (!videoCodec) return null;

  onProgress?.(32, "Preparing MP4 audio & encoder…");
  const audioBuffer = await decodeLocalAudio(audioUrl);

  let canEncodeAudio = false;
  let numberOfChannels = 2;
  let sampleRate = 48000;

  if (audioBuffer && typeof AudioEncoder !== "undefined") {
    numberOfChannels = Math.min(2, audioBuffer.numberOfChannels);
    sampleRate = audioBuffer.sampleRate;
    try {
      const aSupport = await AudioEncoder.isConfigSupported({
        codec: "mp4a.40.2",
        numberOfChannels,
        sampleRate,
        bitrate: 128_000,
      });
      canEncodeAudio = Boolean(aSupport.supported);
    } catch {
      canEncodeAudio = false;
    }
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: "avc",
      width: VIDEO_W,
      height: VIDEO_H,
      frameRate: FPS,
    },
    ...(canEncodeAudio
      ? {
          audio: {
            codec: "aac",
            numberOfChannels,
            sampleRate,
          },
        }
      : {}),
    fastStart: "in-memory",
  });

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      throw err;
    },
  });

  videoEncoder.configure({
    codec: videoCodec,
    width: VIDEO_W,
    height: VIDEO_H,
    bitrate: 4_500_000,
    framerate: FPS,
  });

  let audioEncoder: AudioEncoder | null = null;
  if (canEncodeAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        throw err;
      },
    });
    audioEncoder.configure({
      codec: "mp4a.40.2",
      numberOfChannels,
      sampleRate,
      bitrate: 128_000,
    });
  }

  const stage = document.createElement("canvas");
  stage.width = VIDEO_W;
  stage.height = VIDEO_H;
  const ctx = stage.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  const slideDurationMs = secondsPerSlide * 1000;
  const totalDurationSec = slideCanvases.length * secondsPerSlide;
  const totalFrames = Math.round(totalDurationSec * FPS);
  const frameDurationUs = Math.round(1_000_000 / FPS);

  // Encode all video frames deterministically (0 dropped frames, 0 jitter)
  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (signal?.aborted) {
      videoEncoder.close();
      audioEncoder?.close();
      throw new Error("Cancelled");
    }

    const elapsedMs = (frameIdx / FPS) * 1000;
    const slideIdx = paintCompositeFrame(
      ctx,
      slideCanvases,
      elapsedMs,
      slideDurationMs
    );

    const frame = new VideoFrame(stage, {
      timestamp: frameIdx * frameDurationUs,
      duration: frameDurationUs,
    });

    videoEncoder.encode(frame, { keyFrame: frameIdx % FPS === 0 });
    frame.close();

    if (videoEncoder.encodeQueueSize > 8 || frameIdx % 10 === 0) {
      onProgress?.(
        35 + Math.round((frameIdx / totalFrames) * 50),
        `Encoding MP4 slide ${slideIdx + 1} of ${slideCanvases.length}…`
      );
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Encode looping background song audio chunks
  if (audioEncoder && audioBuffer && typeof AudioData !== "undefined") {
    onProgress?.(88, "Mixing background song…");
    const totalSamples = Math.round(totalDurationSec * sampleRate);
    const chunkSamples = 1024;
    const channelsData = Array.from({ length: numberOfChannels }, (_, ch) =>
      audioBuffer.getChannelData(Math.min(ch, audioBuffer.numberOfChannels - 1))
    );
    const srcLen = audioBuffer.length;

    for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
      if (signal?.aborted) {
        videoEncoder.close();
        audioEncoder.close();
        throw new Error("Cancelled");
      }
      const framesCount = Math.min(chunkSamples, totalSamples - offset);
      const planar = new Float32Array(framesCount * numberOfChannels);
      for (let ch = 0; ch < numberOfChannels; ch++) {
        const src = channelsData[ch];
        const destOffset = ch * framesCount;
        for (let i = 0; i < framesCount; i++) {
          planar[destOffset + i] = src[(offset + i) % srcLen] * 0.65;
        }
      }

      const audioData = new AudioData({
        format: "f32-planar",
        sampleRate,
        numberOfFrames: framesCount,
        numberOfChannels,
        timestamp: Math.round((offset / sampleRate) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }
  }

  onProgress?.(95, "Finalizing MP4 file…");
  await videoEncoder.flush();
  videoEncoder.close();
  if (audioEncoder) {
    await audioEncoder.flush();
    audioEncoder.close();
  }

  muxer.finalize();

  const blob = new Blob([target.buffer], { type: "video/mp4" });
  const url = URL.createObjectURL(blob);
  onProgress?.(100, "MP4 ready!");
  return { blob, url, extension: "mp4", mimeType: "video/mp4" };
}

function pickSupportedMediaRecorderMime(): {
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
    { mimeType: "video/webm", extension: "webm" },
  ];

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: "video/webm", extension: "webm" };
}

async function renderViaMediaRecorderFallback(
  slideCanvases: HTMLCanvasElement[],
  audioUrl: string,
  secondsPerSlide: number,
  onProgress?: (percent: number, label: string) => void,
  signal?: AbortSignal
): Promise<SlideshowVideoResult> {
  const stage = document.createElement("canvas");
  stage.width = VIDEO_W;
  stage.height = VIDEO_H;
  const ctx = stage.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  const tracks: MediaStreamTrack[] = [];

  const videoStream = stage.captureStream(FPS);
  tracks.push(...videoStream.getVideoTracks());

  const decoded = await decodeLocalAudio(audioUrl);
  if (decoded) {
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtx = new AudioContextCtor();
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const dest = audioCtx.createMediaStreamDestination();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.65;
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = decoded;
      audioSource.loop = true;
      audioSource.connect(gain);
      gain.connect(dest);
      tracks.push(...dest.stream.getAudioTracks());
    } catch {
      // Video only fallback
    }
  }

  const combinedStream = new MediaStream(tracks);
  const { mimeType, extension } = pickSupportedMediaRecorderMime();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error("Video recording failed."));
  });

  const slideDurationMs = secondsPerSlide * 1000;
  paintCompositeFrame(ctx, slideCanvases, 0, slideDurationMs);
  recorder.start(500);
  audioSource?.start(0);

  const totalDurationMs = slideDurationMs * slideCanvases.length;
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
        paintCompositeFrame(ctx, slideCanvases, totalDurationMs - 1, slideDurationMs);
        resolve();
        return;
      }
      const idx = paintCompositeFrame(ctx, slideCanvases, elapsed, slideDurationMs);
      onProgress?.(
        35 + Math.round((elapsed / totalDurationMs) * 62),
        `Recording slide ${idx + 1} of ${slideCanvases.length}…`
      );
    }, 33);
  }).finally(() => {
    try {
      audioSource?.stop();
    } catch {}
    audioCtx?.close().catch(() => {});
    if (recorder.state !== "inactive") recorder.stop();
  });

  const blob = await stopPromise;
  const url = URL.createObjectURL(blob);
  onProgress?.(100, "Video ready!");
  return { blob, url, extension, mimeType };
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

  const slides = wrapped.slides;
  if (slides.length === 0) {
    throw new Error("No slides available to render.");
  }

  onProgress?.(5, "Rendering slides…");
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

  try {
    const mp4 = await renderViaWebCodecsMp4(
      slideCanvases,
      audioUrl,
      secondsPerSlide,
      onProgress,
      signal
    );
    if (mp4) return mp4;
  } catch (err) {
    if ((err as Error)?.message === "Cancelled") throw err;
    // Fall back to MediaRecorder if WebCodecs fails on this device
  }

  return renderViaMediaRecorderFallback(
    slideCanvases,
    audioUrl,
    secondsPerSlide,
    onProgress,
    signal
  );
}
