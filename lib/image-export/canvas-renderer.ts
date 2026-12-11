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

let cachedIconPromise: Promise<HTMLImageElement | null> | null = null;
function loadBrandIcon(): Promise<HTMLImageElement | null> {
  if (cachedIconPromise) return cachedIconPromise;
  cachedIconPromise = new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "/icon.jpg";
  });
  return cachedIconPromise;
}

function drawTopMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  darkOnLight: boolean,
  iconImg: HTMLImageElement | null
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fillStyle = darkOnLight ? "#18181a" : "#efece6";
  ctx.fill();

  if (iconImg) {
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(iconImg, cx - 34, cy - 34, 68, 68);
  } else {
    ctx.fillStyle = darkOnLight ? "#efece6" : "#18181a";
    ctx.font = `900 22px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CW", cx, cy + 1);
  }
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
  const iconImg = await loadBrandIcon();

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
  const kicker =
    options.includeYear && !slide.kicker.includes(wrapped.yearLabel)
      ? `${slide.kicker} • ${wrapped.yearLabel}`
      : slide.kicker;
  const data = slide.data ?? {};

  if (archetype === "rings-year") {
    const splitY = Math.round(drawH * 0.72);
    ctx.fillStyle = "#efece6";
    ctx.fillRect(0, 0, drawW, splitY);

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

    drawTopMark(ctx, drawW / 2, 120, true, iconImg);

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

    drawTopMark(ctx, drawW / 2, 120, false, iconImg);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(239,236,230,0.65)";
    ctx.font = `700 24px "JetBrains Mono", monospace`;
    ctx.fillText(kicker.toUpperCase(), drawW / 2, drawH * 0.29, drawW - 140);

    if (statPrimary) {
      const size = statPrimary.length <= 7 ? 165 : 108;
      ctx.fillStyle = "#7d6bf2";
      ctx.font = `900 ${size}px "Archivo Black", Impact, sans-serif`;
      ctx.fillText(statPrimary, drawW / 2, drawH * 0.34, drawW - 120);
    }

    let y = drawH * 0.48;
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

    // Reply-speed comparison pills if present
    if (Array.isArray(data.replies)) {
      const replies = (data.replies as Array<{ name: string; medianLabel: string }>).slice(0, 2);
      y += 32;
      for (let i = 0; i < replies.length; i++) {
        const r = replies[i];
        const boxW = drawW - 240;
        const boxX = 120;
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.beginPath();
        ctx.roundRect(boxX, y, boxW, 74, 18);
        ctx.fill();
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 34px "Space Grotesk", sans-serif`;
        ctx.fillText(`${i === 0 ? "⚡ " : ""}${sanitize(r.name)}`, boxX + 26, y + 38, boxW * 0.58);
        ctx.textAlign = "right";
        ctx.fillStyle = "#7d6bf2";
        ctx.font = `700 28px "JetBrains Mono", monospace`;
        ctx.fillText(r.medianLabel, boxX + boxW - 26, y + 38);
        y += 90;
      }
    }
    ctx.restore();
  } else if (archetype === "cream-blocks") {
    ctx.fillStyle = "#efece6";
    ctx.fillRect(0, 0, drawW, drawH);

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

    const dots: Array<[number, number, string]> = [
      [810, drawH - 360, "#53c619"],
      [940, drawH - 360, "#e33519"],
      [810, drawH - 270, "#18181a"],
      [875, drawH - 270, "#53c619"],
      [940, drawH - 270, "#18181a"],
      [810, drawH - 180, "#e33519"],
      [875, drawH - 180, "#18181a"],
    ];
    for (const [dx, dy, color] of dots) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(dx, dy, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTopMark(ctx, drawW / 2, 120, true, iconImg);

    const isAwards = Array.isArray(data.awards);
    const awardsList = isAwards ? (data.awards as AwardItem[]).slice(0, 4) : [];
    const blocks: string[] = [];
    if (Array.isArray(data.topWords)) {
      for (const w of (data.topWords as Array<{ word: string; count: number }>).slice(0, 5)) {
        blocks.push(sanitize(`${w.word} · ${w.count}`));
      }
    } else if (Array.isArray(data.topFive)) {
      for (const r of (data.topFive as Array<{ rank: number; name: string; percentage: number }>).slice(0, 5)) {
        blocks.push(sanitize(`#${r.rank} ${r.name} · ${r.percentage}%`));
      }
    } else if (!isAwards) {
      blocks.push(statPrimary || headline);
    }

    let y = Math.round(drawH * 0.2);
    const padX = 92;

    ctx.save();
    ctx.font = `700 34px "Space Grotesk", sans-serif`;
    const kw = Math.min(drawW - padX * 2, ctx.measureText(kicker).width + 56);
    ctx.fillStyle = "#18181a";
    ctx.fillRect(padX, y, kw, 72);
    ctx.fillStyle = "#efece6";
    ctx.textBaseline = "middle";
    ctx.fillText(kicker, padX + 28, y + 36, kw - 56);
    y += 96;

    if (isAwards) {
      for (const a of awardsList) {
        const titleTxt = a.title.toUpperCase();
        const winnerTxt = sanitize(a.winner);
        ctx.font = `700 22px "JetBrains Mono", monospace`;
        const tw = ctx.measureText(titleTxt).width;
        ctx.font = `900 48px "Archivo Black", Impact, sans-serif`;
        const ww = ctx.measureText(winnerTxt).width;
        const bw = Math.min(drawW - padX * 2, Math.max(tw, ww) + 64);
        const boxH = 114;

        ctx.fillStyle = "#18181a";
        ctx.fillRect(padX, y, bw, boxH);

        ctx.fillStyle = "#53c619";
        ctx.font = `700 22px "JetBrains Mono", monospace`;
        ctx.textBaseline = "top";
        ctx.fillText(titleTxt, padX + 32, y + 16, bw - 64);

        ctx.fillStyle = "#efece6";
        ctx.font = `900 46px "Archivo Black", Impact, sans-serif`;
        ctx.fillText(winnerTxt, padX + 32, y + 48, bw - 64);

        y += boxH + 18;
      }
    } else {
      blocks.forEach((lbl, idx) => {
        const fSize = idx === 0 ? 64 : 44;
        const boxH = idx === 0 ? 100 : 78;
        ctx.font = `900 ${fSize}px "Archivo Black", Impact, sans-serif`;
        const bw = Math.min(drawW - padX * 2, ctx.measureText(lbl).width + 64);
        ctx.fillStyle = "#18181a";
        ctx.fillRect(padX, y, bw, boxH);
        ctx.fillStyle = "#efece6";
        ctx.fillText(lbl, padX + 32, y + boxH / 2 + 2, bw - 64);
        y += boxH + 16;
      });
    }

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
    // Open Editorial Spotlight & Summary (Zero gray square boxes!)
    ctx.fillStyle = "#18181a";
    ctx.fillRect(0, 0, drawW, drawH);

    ctx.save();
    ctx.strokeStyle = "rgba(239,236,230,0.14)";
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

    drawTopMark(ctx, drawW / 2, 120, false, iconImg);

    if (slide.kind === "summary") {
      const padX = 88;
      const contentW = drawW - padX * 2;
      let y = Math.round(drawH * 0.21);

      // Green pill kicker
      ctx.save();
      ctx.font = `700 24px "JetBrains Mono", monospace`;
      const kw = Math.min(contentW, ctx.measureText(kicker.toUpperCase()).width + 52);
      ctx.fillStyle = "#53c619";
      ctx.beginPath();
      ctx.roundRect(padX, y, kw, 48, 24);
      ctx.fill();
      ctx.fillStyle = "#18181a";
      ctx.textBaseline = "middle";
      ctx.fillText(kicker.toUpperCase(), padX + 26, y + 25, kw - 52);
      y += 76;

      // Bold headline
      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "top";
      ctx.font = `900 76px "Archivo Black", Impact, sans-serif`;
      for (const line of wrapTextLines(ctx, headline, contentW).slice(0, 2)) {
        ctx.fillText(line, padX, y);
        y += 88;
      }
      y += 28;

      const sData = data as Record<string, string | number | undefined>;
      const rows: Array<[string, string, string]> = [
        [
          "TOTAL MESSAGES",
          String(sData.totalMessages?.toLocaleString?.() ?? statPrimary ?? "0"),
          "#53c619",
        ],
        [
          sData.totalWords ? "WORDS WRITTEN" : "ACTIVE VOICES",
          String(sData.totalWords ?? sData.activeParticipants ?? "—"),
          "#ffffff",
        ],
        ["ACTIVE DAYS", String(sData.activeDays ?? "—"), "#ffffff"],
        [
          sData.longestStreak ? "BEST STREAK" : "BUSIEST DAY",
          String(sData.longestStreak ?? sData.busiestDay ?? "—"),
          "#7d6bf2",
        ],
        ["TOP WORD", sanitize(String(sData.topWord ?? "—")), "#53c619"],
        ["TOP EMOJI", String(sData.topEmoji ?? "💬"), "#ffffff"],
        [
          sData.fastestReplier ? "FASTEST REPLIER" : "GROUP CEO",
          sanitize(String(sData.fastestReplier ?? sData.ceo ?? "—")),
          "#ffffff",
        ],
        ["NIGHT OWL", sanitize(String(sData.nightOwl ?? "—")), "#e33519"],
      ];

      const colW = (contentW - 48) / 2;
      for (let i = 0; i < rows.length; i += 2) {
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(drawW - padX, y);
        ctx.stroke();

        for (let c = 0; c < 2; c++) {
          const item = rows[i + c];
          if (!item) continue;
          const [label, val, valColor] = item;
          const x = padX + c * (colW + 48);

          ctx.textBaseline = "top";
          ctx.textAlign = "left";
          ctx.fillStyle = "rgba(255,255,255,0.58)";
          ctx.font = `700 22px "JetBrains Mono", monospace`;
          ctx.fillText(label, x, y + 24, colW);

          ctx.fillStyle = valColor;
          ctx.font = `900 42px "Archivo Black", Impact, sans-serif`;
          ctx.fillText(val, x, y + 60, colW);
        }

        y += 140;
      }

      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(drawW - padX, y);
      ctx.stroke();

      if (options.includeCaption) {
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = "rgba(255,255,255,0.58)";
        ctx.font = `700 22px "JetBrains Mono", monospace`;
        ctx.fillText(caption, drawW / 2, y + 40, contentW);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font = `700 24px "JetBrains Mono", monospace`;
      const kw = Math.min(drawW - 160, ctx.measureText(kicker.toUpperCase()).width + 56);
      ctx.fillStyle = "#53c619";
      ctx.beginPath();
      ctx.roundRect((drawW - kw) / 2, drawH * 0.27, kw, 50, 25);
      ctx.fill();
      ctx.fillStyle = "#18181a";
      ctx.fillText(kicker.toUpperCase(), drawW / 2, drawH * 0.27 + 26, kw - 40);

      let y = drawH * 0.35;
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
        ctx.font = `900 46px "Archivo Black", Impact, sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(statSecondary, drawW / 2, y, drawW - 120);
        y += 66;
      }

      if (Array.isArray(data.topEmojis) && data.topEmojis.length > 0) {
        const emojiRow = (data.topEmojis as Array<{ emoji: string; count: number }>)
          .slice(0, 4)
          .map((e) => `${e.emoji} ${e.count}`)
          .join("   ");
        ctx.fillStyle = "#efece6";
        ctx.font = `700 42px "Space Grotesk", sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(emojiRow, drawW / 2, y, drawW - 140);
        y += 66;
      }

      if (Array.isArray(data.participants)) {
        const parts = (data.participants as Array<{ name: string; percentage: number }>).slice(0, 2);
        const barW = drawW - 280;
        const barX = 140;
        y += 10;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          ctx.textAlign = "left";
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 36px "Space Grotesk", sans-serif`;
          ctx.fillText(sanitize(p.name), barX, y, barW * 0.68);
          ctx.textAlign = "right";
          ctx.fillStyle = i === 0 ? "#53c619" : "rgba(255,255,255,0.85)";
          ctx.font = `700 28px "JetBrains Mono", monospace`;
          ctx.fillText(`${p.percentage}%`, barX + barW, y);
          y += 42;

          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.beginPath();
          ctx.roundRect(barX, y, barW, 20, 10);
          ctx.fill();
          ctx.fillStyle = i === 0 ? "#53c619" : "#7d6bf2";
          ctx.beginPath();
          ctx.roundRect(barX, y, Math.max(20, (barW * p.percentage) / 100), 20, 10);
          ctx.fill();
          y += 42;
        }
        ctx.textAlign = "center";
      }

      ctx.textBaseline = "top";
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 50px "Space Grotesk", sans-serif`;
      for (const line of wrapTextLines(ctx, headline, drawW - 160).slice(0, 2)) {
        ctx.fillText(line, drawW / 2, y);
        y += 64;
      }
      if (options.includeCaption) {
        ctx.fillStyle = "rgba(239,236,230,0.75)";
        ctx.font = `500 32px "Space Grotesk", sans-serif`;
        y += 14;
        for (const line of wrapTextLines(ctx, caption, drawW - 180).slice(0, 2)) {
          ctx.fillText(line, drawW / 2, y);
          y += 44;
        }
      }
      ctx.restore();
    }
  }

  ctx.save();
  const isLightFooter = archetype === "cream-blocks";
  ctx.fillStyle = isLightFooter ? "rgba(24,24,26,0.55)" : "rgba(239,236,230,0.45)";
  ctx.font = `700 20px "JetBrains Mono", monospace`;
  ctx.textBaseline = "bottom";
  ctx.fillText("CHATWRAPPED", 64, drawH - 42);
  ctx.textAlign = "right";
  ctx.fillText("@KOSHIK.AI", drawW - 64, drawH - 42);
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
