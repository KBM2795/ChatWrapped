import type { AwardItem, WrappedResult, WrappedSlide } from "@/types/chat";

export type CardFormat = "story" | "feed" | "square";

export const CARD_DIMENSIONS: Record<
  CardFormat,
  { width: number; height: number; label: string; ratioLabel: string }
> = {
  story: {
    width: 1080,
    height: 1920,
    label: "Instagram Story",
    ratioLabel: "1080 × 1920",
  },
  feed: {
    width: 1080,
    height: 1350,
    label: "Instagram Feed",
    ratioLabel: "1080 × 1350",
  },
  square: {
    width: 1080,
    height: 1080,
    label: "Square Post",
    ratioLabel: "1080 × 1080",
  },
};

export interface ShareCardOptions {
  format: CardFormat;
  hideNames: boolean;
  includeYear: boolean;
  includeCaption: boolean;
  customHeadline?: string;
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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function redactNamesFromText(
  text: string,
  displayNames: Record<string, string>
): string {
  let out = text;
  const values = Object.values(displayNames)
    .filter((v) => v && v.length >= 2)
    .sort((a, b) => b.length - a.length);

  for (const name of values) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "gi"), "Someone");
  }
  out = out.replace(/\+?\d[\d\s\-()]{6,}\d/g, "Contact");
  return out;
}

function drawTopMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  darkOnLight: boolean
) {
  ctx.save();
  ctx.fillStyle = darkOnLight ? "#18181a" : "#efece6";
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = darkOnLight ? "#efece6" : "#18181a";
  ctx.font = `900 22px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CW", cx, cy + 1);
  ctx.restore();
}

export async function renderSlideToCanvas(
  slide: WrappedSlide,
  wrapped: WrappedResult,
  options: ShareCardOptions,
  scaleOverride?: { width: number; height: number }
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const baseDims = CARD_DIMENSIONS[options.format];
  const width = scaleOverride?.width ?? baseDims.width;
  const height = scaleOverride?.height ?? baseDims.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D rendering is not supported in this browser.");
  }

  const scaleX = width / baseDims.width;
  const scaleY = height / baseDims.height;
  if (scaleX !== 1 || scaleY !== 1) {
    ctx.scale(scaleX, scaleY);
  }
  const drawW = baseDims.width;
  const drawH = baseDims.height;
  const archetype = getArchetype(slide);

  const sanitize = (txt: string) =>
    options.hideNames ? redactNamesFromText(txt, wrapped.displayNames) : txt;

  const headline = sanitize(options.customHeadline?.trim() || slide.headline);
  const caption = sanitize(slide.caption);
  const statPrimary = slide.statPrimary ? sanitize(slide.statPrimary) : "";
  const statSecondary = slide.statSecondary ? sanitize(slide.statSecondary) : "";
  const kicker = options.includeYear
    ? `${slide.kicker} • ${wrapped.yearLabel}`
    : slide.kicker;

  if (archetype === "rings-year") {
    const splitY = Math.round(drawH * 0.72);
    // Cream top
    ctx.fillStyle = "#efece6";
    ctx.fillRect(0, 0, drawW, splitY);

    // Concentric black rings clipped to top area
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, drawW, splitY);
    ctx.clip();
    ctx.strokeStyle = "#18181a";
    const radii = [560, 470, 380, 290, 200, 110];
    radii.forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 48 : 38;
      ctx.beginPath();
      ctx.arc(drawW / 2, 260, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(drawW / 2, splitY - 60, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();

    drawTopMark(ctx, drawW / 2, 120, true);

    // Giant crimson stat
    if (statPrimary) {
      ctx.save();
      const size = statPrimary.length <= 5 ? 240 : 120;
      ctx.font = `900 ${size}px "Archivo Black", Impact, sans-serif`;
      ctx.fillStyle = "#e33519";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(statPrimary, drawW / 2, splitY * 0.52, drawW - 100);
      ctx.restore();
    }

    // Matte black footer block
    ctx.fillStyle = "#18181a";
    ctx.fillRect(0, splitY, drawW, drawH - splitY);

    ctx.save();
    ctx.fillStyle = "#efece6";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `700 46px "Space Grotesk", sans-serif`;
    const hLines = wrapTextLines(ctx, headline, drawW - 140).slice(0, 2);
    let y = splitY + 64;
    for (const line of hLines) {
      ctx.fillText(line, drawW / 2, y);
      y += 58;
    }
    if (options.includeCaption) {
      ctx.font = `500 30px "Space Grotesk", sans-serif`;
      ctx.fillStyle = "rgba(239,236,230,0.75)";
      const cLines = wrapTextLines(ctx, caption, drawW - 160).slice(0, 2);
      y += 14;
      for (const line of cLines) {
        ctx.fillText(line, drawW / 2, y);
        y += 42;
      }
    }
    ctx.restore();
  } else if (archetype === "matte-ribbon") {
    ctx.fillStyle = "#18181a";
    ctx.fillRect(0, 0, drawW, drawH);

    // Thin sweeping curves + zebra stripes bottom-right
    ctx.save();
    ctx.strokeStyle = "rgba(239,236,230,0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, drawH * 0.78);
    ctx.bezierCurveTo(drawW * 0.25, drawH * 0.65, drawW * 0.55, drawH * 0.85, drawW + 40, drawH * 0.62);
    ctx.stroke();

    ctx.strokeStyle = "#efece6";
    ctx.lineWidth = 20;
    for (let offset = 0; offset <= 240; offset += 40) {
      ctx.beginPath();
      ctx.moveTo(drawW * 0.36 + offset, drawH + 40);
      ctx.quadraticCurveTo(drawW * 0.55 + offset, drawH * 0.78, drawW + 40, drawH * 0.72 + offset * 0.5);
      ctx.stroke();
    }
    ctx.restore();

    drawTopMark(ctx, drawW / 2, 120, false);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(239,236,230,0.65)";
    ctx.font = `700 24px "JetBrains Mono", monospace`;
    ctx.fillText(kicker.toUpperCase(), drawW / 2, drawH * 0.34, drawW - 140);

    if (statPrimary) {
      const size = statPrimary.length <= 7 ? 165 : 108;
      ctx.fillStyle = "#7d6bf2";
      ctx.font = `900 ${size}px "Archivo Black", Impact, sans-serif`;
      ctx.fillText(statPrimary, drawW / 2, drawH * 0.39, drawW - 120);
    }

    let y = drawH * 0.53;
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 48px "Space Grotesk", sans-serif`;
    for (const line of wrapTextLines(ctx, headline, drawW - 180).slice(0, 2)) {
      ctx.fillText(line, drawW / 2, y);
      y += 60;
    }

    if (options.includeCaption) {
      ctx.fillStyle = "rgba(239,236,230,0.75)";
      ctx.font = `500 32px "Space Grotesk", sans-serif`;
      y += 14;
      for (const line of wrapTextLines(ctx, caption, drawW - 200).slice(0, 2)) {
        ctx.fillText(line, drawW / 2, y);
        y += 44;
      }
    }
    ctx.restore();
  } else if (archetype === "cream-blocks") {
    ctx.fillStyle = "#efece6";
    ctx.fillRect(0, 0, drawW, drawH);

    // Thin black loop lines
    ctx.save();
    ctx.strokeStyle = "#18181a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-40, 220);
    ctx.bezierCurveTo(300, 60, 720, 380, 1020, 120);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(drawW + 30, 650);
    ctx.bezierCurveTo(680, 600, 620, 1150, drawW + 30, 1380);
    ctx.stroke();
    ctx.restore();

    // Scattered dots bottom-right
    const dots: Array<[number, number, string]> = [
      [810, 1460, "#53c619"],
      [940, 1460, "#e33519"],
      [810, 1550, "#18181a"],
      [875, 1550, "#53c619"],
      [940, 1550, "#18181a"],
      [810, 1640, "#e33519"],
      [875, 1640, "#18181a"],
    ];
    for (const [dx, dy, color] of dots) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(dx, dy, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTopMark(ctx, drawW / 2, 120, true);

    const blocks: string[] = [];
    const data = slide.data ?? {};
    if (Array.isArray(data.topWords)) {
      for (const w of (data.topWords as Array<{ word: string; count: number }>).slice(0, 5)) {
        blocks.push(sanitize(`${w.word} · ${w.count}`));
      }
    } else if (Array.isArray(data.topFive)) {
      for (const r of (data.topFive as Array<{ rank: number; name: string; percentage: number }>).slice(0, 5)) {
        blocks.push(sanitize(`#${r.rank} ${r.name} (${r.percentage}%)`));
      }
    } else if (Array.isArray(data.awards)) {
      for (const a of (data.awards as AwardItem[]).slice(0, 4)) {
        blocks.push(sanitize(`${a.title}: ${a.winner}`));
      }
    } else {
      blocks.push(statPrimary || headline);
    }

    let y = 380;
    const padX = 92;

    // Kicker block
    ctx.save();
    ctx.font = `700 34px "Space Grotesk", sans-serif`;
    const kw = Math.min(drawW - padX * 2, ctx.measureText(kicker).width + 56);
    ctx.fillStyle = "#18181a";
    ctx.fillRect(padX, y, kw, 72);
    ctx.fillStyle = "#efece6";
    ctx.textBaseline = "middle";
    ctx.fillText(kicker, padX + 28, y + 36, kw - 56);
    y += 96;

    blocks.forEach((lbl, idx) => {
      const fSize = idx === 0 ? 74 : 52;
      const boxH = idx === 0 ? 112 : 84;
      ctx.font = `900 ${fSize}px "Archivo Black", Impact, sans-serif`;
      const bw = Math.min(drawW - padX * 2, ctx.measureText(lbl).width + 64);
      ctx.fillStyle = "#18181a";
      ctx.fillRect(padX, y, bw, boxH);
      ctx.fillStyle = "#efece6";
      ctx.fillText(lbl, padX + 32, y + boxH / 2 + 2, bw - 64);
      y += boxH + 18;
    });

    if (Array.isArray(data.topEmojis) && data.topEmojis.length > 0) {
      const emojiLine = (data.topEmojis as Array<{ emoji: string; count: number }>)
        .slice(0, 4)
        .map((e) => `${e.emoji} ${e.count}`)
        .join("   ");
      ctx.font = `700 40px "Space Grotesk", sans-serif`;
      const ew = Math.min(drawW - padX * 2, ctx.measureText(emojiLine).width + 56);
      ctx.fillStyle = "#18181a";
      ctx.fillRect(padX, y + 8, ew, 76);
      ctx.fillStyle = "#efece6";
      ctx.fillText(emojiLine, padX + 28, y + 48, ew - 56);
    }
    ctx.restore();
  } else {
    // Open Editorial Spotlight (Zero gray square box!)
    ctx.fillStyle = "#18181a";
    ctx.fillRect(0, 0, drawW, drawH);

    // Radiating petals
    ctx.save();
    ctx.strokeStyle = "rgba(239,236,230,0.25)";
    ctx.lineWidth = 3;
    const cx = drawW / 2;
    const cy = drawH * 0.44;
    for (let a = 0; a < 6; a++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-180, -480, 180, -480, 0, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    drawTopMark(ctx, drawW / 2, 120, false);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Kicker pill
    ctx.font = `700 24px "JetBrains Mono", monospace`;
    const kw = Math.min(drawW - 160, ctx.measureText(kicker.toUpperCase()).width + 56);
    ctx.fillStyle = "#53c619";
    ctx.beginPath();
    ctx.roundRect((drawW - kw) / 2, drawH * 0.3, kw, 50, 25);
    ctx.fill();
    ctx.fillStyle = "#18181a";
    ctx.fillText(kicker.toUpperCase(), drawW / 2, drawH * 0.3 + 26, kw - 40);

    let y = drawH * 0.38;
    if (statPrimary) {
      const isEmoji = slide.kind === "top-emoji";
      const fSize = isEmoji ? 210 : statPrimary.length > 8 ? 96 : 148;
      ctx.font = isEmoji
        ? `${fSize}px sans-serif`
        : `900 ${fSize}px "Archivo Black", Impact, sans-serif`;
      ctx.fillStyle = "#efece6";
      ctx.textBaseline = "top";
      ctx.fillText(statPrimary, drawW / 2, y, drawW - 120);
      y += isEmoji ? 230 : fSize + 24;
    }

    if (statSecondary) {
      ctx.fillStyle = "#7d6bf2";
      ctx.font = `700 28px "JetBrains Mono", monospace`;
      ctx.textBaseline = "top";
      ctx.fillText(statSecondary.toUpperCase(), drawW / 2, y, drawW - 140);
      y += 58;
    }

    const sData = slide.data ?? {};
    if (Array.isArray(sData.topEmojis) && sData.topEmojis.length > 0) {
      const emojiRow = (sData.topEmojis as Array<{ emoji: string; count: number }>)
        .slice(0, 4)
        .map((e) => `${e.emoji} ${e.count}`)
        .join("   ");
      ctx.fillStyle = "#efece6";
      ctx.font = `700 42px "Space Grotesk", sans-serif`;
      ctx.textBaseline = "top";
      ctx.fillText(emojiRow, drawW / 2, y, drawW - 140);
      y += 66;
    }

    // Headline + caption cleanly centered
    ctx.textBaseline = "top";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 52px "Space Grotesk", sans-serif`;
    for (const line of wrapTextLines(ctx, headline, drawW - 160).slice(0, 2)) {
      ctx.fillText(line, drawW / 2, y);
      y += 66;
    }
    if (options.includeCaption) {
      ctx.fillStyle = "rgba(239,236,230,0.75)";
      ctx.font = `500 32px "Space Grotesk", sans-serif`;
      y += 16;
      for (const line of wrapTextLines(ctx, caption, drawW - 180).slice(0, 2)) {
        ctx.fillText(line, drawW / 2, y);
        y += 44;
      }
    }
    ctx.restore();
  }

  // Footer attribution
  ctx.save();
  const isLightFooter = archetype === "cream-blocks";
  ctx.fillStyle = isLightFooter ? "rgba(24,24,26,0.55)" : "rgba(239,236,230,0.55)";
  ctx.font = `700 20px "JetBrains Mono", monospace`;
  ctx.textBaseline = "bottom";
  ctx.fillText("CHATWRAPPED • WRAPPED.KOSHIK.APP", 64, drawH - 42);
  ctx.textAlign = "right";
  ctx.fillText("BUILT BY @KOSHIK.AI", drawW - 64, drawH - 42);
  ctx.restore();

  return canvas;
}

export async function renderSlideToCanvasDataUrl(
  slide: WrappedSlide,
  wrapped: WrappedResult,
  options: ShareCardOptions
): Promise<{ dataUrl: string; blob: Blob }> {
  const canvas = await renderSlideToCanvas(slide, wrapped, options);
  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG export failed"))),
      "image/png"
    );
  });

  return { dataUrl, blob };
}
