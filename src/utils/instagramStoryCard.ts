import {
  BRAND_MOTTO,
  buildInstagramCaption,
  extractExecutiveHighlight,
  getDisplaySiteHost,
  getInstagramCardCopy,
  INSTAGRAM_STORY_FILENAME,
} from '../../instagramShareHelpers.js';
import { BRAND_NAME, getCategoryLabel } from '../i18n/translations';
import {
  type CommunityReportSummary,
  type SupportedLanguage,
} from '../types';

const CANVAS_WIDTH = 1080;
const CANVAS_HEIGHT = 1920;

const SERIF_STACK = `'Fraunces', Georgia, 'Times New Roman', serif`;
const SANS_STACK = `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;

export type InstagramShareOutcome =
  | { method: 'web-share' }
  | { method: 'cancelled' }
  | { method: 'download'; captionCopied: boolean };

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radii: number | [number, number, number, number]
): void {
  const [tl, tr, br, bl] =
    typeof radii === 'number' ? [radii, radii, radii, radii] : radii;
  const maxR = Math.min(width / 2, height / 2);
  const rTL = Math.min(tl, maxR);
  const rTR = Math.min(tr, maxR);
  const rBR = Math.min(br, maxR);
  const rBL = Math.min(bl, maxR);

  ctx.beginPath();
  ctx.moveTo(x + rTL, y);
  ctx.lineTo(x + width - rTR, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + rTR);
  ctx.lineTo(x + width, y + height - rBR);
  ctx.quadraticCurveTo(x + width, y + height, x + width - rBR, y + height);
  ctx.lineTo(x + rBL, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - rBL);
  ctx.lineTo(x, y + rTL);
  ctx.quadraticCurveTo(x, y, x + rTL, y);
  ctx.closePath();
}

function clampWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const cleaned = text.replace(/[,;:\s]+$/g, '');
  if (ctx.measureText(`${cleaned}…`).width <= maxWidth) {
    return `${cleaned}…`;
  }
  let end = cleaned.length;
  while (end > 1 && ctx.measureText(`${cleaned.slice(0, end)}…`).width > maxWidth) {
    end -= 1;
  }
  return `${cleaned.slice(0, end).replace(/[,;:\s]+$/g, '')}…`;
}

function breakLongWord(
  ctx: CanvasRenderingContext2D,
  word: string,
  maxWidth: number
): string[] {
  const parts: string[] = [];
  let current = '';
  for (const ch of word) {
    const candidate = current + ch;
    if (ctx.measureText(candidate).width <= maxWidth || current.length === 0) {
      current = candidate;
    } else {
      parts.push(current);
      current = ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized || maxLines <= 0) return [];

  const rawWords = normalized.split(' ');
  const words: string[] = [];
  for (const w of rawWords) {
    if (ctx.measureText(w).width > maxWidth) {
      words.push(...breakLongWord(ctx, w, maxWidth));
    } else {
      words.push(w);
    }
  }

  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
      continue;
    }

    if (lines.length === maxLines - 1) {
      lines.push(clampWithEllipsis(ctx, currentLine || word, maxWidth));
      return lines;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      lines.push(word);
      currentLine = '';
    }
  }

  if (currentLine) {
    if (lines.length >= maxLines) {
      lines[maxLines - 1] = clampWithEllipsis(ctx, lines[maxLines - 1], maxWidth);
    } else {
      lines.push(currentLine);
    }
  }

  return lines.slice(0, maxLines);
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number
): number {
  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function drawWaveLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
): void {
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.65, '#1d4ed8');
  grad.addColorStop(1, '#4f46e5');

  ctx.save();
  drawRoundedRectPath(ctx, x, y, size, size, size * 0.25);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Double wave strokes matching App.tsx brand mark
  const scale = size / 24;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.3 * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const yOffset of [10, 15.5]) {
    ctx.beginPath();
    ctx.moveTo(x + 3.5 * scale, y + yOffset * scale);
    ctx.bezierCurveTo(
      x + 6 * scale,
      y + (yOffset - 3) * scale,
      x + 9 * scale,
      y + (yOffset - 3) * scale,
      x + 11.5 * scale,
      y + yOffset * scale
    );
    ctx.bezierCurveTo(
      x + 14 * scale,
      y + (yOffset + 3) * scale,
      x + 17 * scale,
      y + (yOffset + 3) * scale,
      x + 20.5 * scale,
      y + (yOffset - 2.2) * scale
    );
    ctx.stroke();
  }
  ctx.restore();
}

async function waitForFontsBriefly(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, 400);
      }),
    ]);
  } catch {
    // Missing or blocked fonts should never fail PNG export
  }
}

function canvasToPngFile(canvas: HTMLCanvasElement): Promise<File> {
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas failed to export PNG blob.'));
        return;
      }
      resolve(
        new File([blob], INSTAGRAM_STORY_FILENAME, { type: 'image/png' })
      );
    }, 'image/png');
  });
}

function formatGeneratedTimestamp(
  isoString: string,
  language: SupportedLanguage
): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  const locale =
    language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

/**
 * Renders a crisp 1080×1920 (9:16) Instagram Story PNG matching OndaClara's
 * visual identity using only Canvas 2D primitives (zero CORS tainting risk).
 */
export async function renderInstagramStoryFile(
  summary: CommunityReportSummary,
  language: SupportedLanguage,
  siteHost?: string
): Promise<File> {
  await waitForFontsBriefly();

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  const cardCopy = getInstagramCardCopy(language);
  const displayHost = getDisplaySiteHost(
    siteHost ?? (typeof window !== 'undefined' ? window.location.host : '')
  );
  const primaryIssue = summary.stats.topCategory
    ? getCategoryLabel(summary.stats.topCategory, language)
    : cardCopy.noneYet;
  const totalMedia = summary.stats.totalPhotos + summary.stats.totalVideos;
  const generatedStr = formatGeneratedTimestamp(summary.generatedAt, language);
  const executiveHighlight = extractExecutiveHighlight(
    summary.report.executiveSummary,
    { maxSentences: 3, maxChars: 340 }
  );

  // 1. Background gradient + subtle radial glows
  const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#eef6fd');
  bgGrad.addColorStop(0.5, '#e8f1fb');
  bgGrad.addColorStop(1, '#dceafa');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const glowTop = ctx.createRadialGradient(140, 80, 40, 140, 80, 560);
  glowTop.addColorStop(0, 'rgba(2, 132, 199, 0.16)');
  glowTop.addColorStop(1, 'rgba(2, 132, 199, 0)');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 700);

  const glowBottom = ctx.createRadialGradient(920, 1800, 40, 920, 1800, 560);
  glowBottom.addColorStop(0, 'rgba(13, 148, 136, 0.13)');
  glowBottom.addColorStop(1, 'rgba(13, 148, 136, 0)');
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 1200, CANVAS_WIDTH, 720);

  // 2. Main elevated white card container
  const cardX = 56;
  const cardY = 76;
  const cardW = 968;
  const cardH = 1768;
  const cardR = 44;

  ctx.save();
  ctx.shadowColor = 'rgba(12, 35, 64, 0.14)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.strokeStyle = '#d6e4f2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Top Header Banner (dark-to-bright blue gradient)
  const headerH = 404;
  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, headerH, [cardR, cardR, 0, 0]);
  ctx.clip();

  const headerGrad = ctx.createLinearGradient(
    cardX,
    cardY,
    cardX + cardW,
    cardY + headerH
  );
  headerGrad.addColorStop(0, '#0c2340');
  headerGrad.addColorStop(0.58, '#1d4ed8');
  headerGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Subtle decorative translucent wave arcs on right
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 22;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(cardX + cardW + 40, cardY + 210, 170 + i * 76, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Logo + Brand Name + Motto
  drawWaveLogo(ctx, 100, 118, 72);

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 50px ${SERIF_STACK}`;
  ctx.fillText(BRAND_NAME, 192, 115);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = `700 19px ${SANS_STACK}`;
  ctx.fillText(BRAND_MOTTO.toUpperCase(), 194, 172);

  // Kicker pill badge
  const pillX = 100;
  const pillY = 224;
  const pillPadX = 24;
  ctx.font = `700 20px ${SANS_STACK}`;
  const kickerText = cardCopy.bannerKicker;
  const pillW = Math.min(
    cardW - 88,
    ctx.measureText(kickerText).width + pillPadX * 2
  );
  const pillH = 48;

  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    kickerText.length > 44
      ? clampWithEllipsis(ctx, kickerText, pillW - pillPadX * 2)
      : kickerText,
    pillX + pillPadX,
    pillY + pillH / 2 + 1
  );

  // Report title (up to 2 lines)
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 36px ${SERIF_STACK}`;
  const titleLines = wrapCanvasText(ctx, summary.report.title, cardW - 88, 2);
  drawLines(ctx, titleLines, 100, 298, 46);

  // Generated date line
  ctx.fillStyle = '#bae6fd';
  ctx.font = `500 22px ${SANS_STACK}`;
  ctx.fillText(`${cardCopy.generatedLabel}: ${generatedStr}`, 100, 422);

  ctx.restore();

  // 4. 2x2 KPI Grid
  const kpiX = 96;
  const kpiY = 514;
  const kpiGap = 28;
  const kpiW = 430;
  const kpiH = 220;

  const kpis: Array<{
    label: string;
    value: string;
    accent: string;
    isNumeric: boolean;
    valueColor: string;
    fontSize: number;
  }> = [
    {
      label: cardCopy.statTotal,
      value: String(summary.stats.totalComplaints),
      accent: '#1d4ed8',
      isNumeric: true,
      valueColor: '#1d4ed8',
      fontSize: 70,
    },
    {
      label: cardCopy.statTopIssue,
      value: primaryIssue,
      accent: '#ea580c',
      isNumeric: false,
      valueColor: '#0c2340',
      fontSize: 34,
    },
    {
      label: cardCopy.statMedia,
      value: String(totalMedia),
      accent: '#0d9488',
      isNumeric: true,
      valueColor: '#0d9488',
      fontSize: 70,
    },
    {
      label: cardCopy.statWindow,
      value: summary.stats.dateRangeLabel || '—',
      accent: '#0284c7',
      isNumeric: false,
      valueColor: '#0c2340',
      fontSize: 30,
    },
  ];

  kpis.forEach((kpi, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = kpiX + col * (kpiW + kpiGap);
    const y = kpiY + row * (kpiH + kpiGap);

    // Card background
    drawRoundedRectPath(ctx, x, y, kpiW, kpiH, 24);
    ctx.fillStyle = '#f8fbff';
    ctx.fill();
    ctx.strokeStyle = '#d6e4f2';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top accent bar clipped inside rounded card top
    ctx.save();
    drawRoundedRectPath(ctx, x, y, kpiW, kpiH, 24);
    ctx.clip();
    ctx.fillStyle = kpi.accent;
    ctx.fillRect(x, y, kpiW, 8);
    ctx.restore();

    // Label (uppercase)
    ctx.fillStyle = '#5c748d';
    ctx.font = `700 20px ${SANS_STACK}`;
    ctx.textBaseline = 'top';
    const labelLines = wrapCanvasText(
      ctx,
      kpi.label.toUpperCase(),
      kpiW - 56,
      2
    );
    const afterLabelY = drawLines(ctx, labelLines, x + 28, y + 32, 26);

    // Value
    ctx.fillStyle = kpi.valueColor;
    if (kpi.isNumeric) {
      ctx.font = `700 ${kpi.fontSize}px ${SERIF_STACK}`;
      ctx.fillText(kpi.value, x + 28, Math.max(afterLabelY + 14, y + 92));
    } else {
      ctx.font = `700 ${kpi.fontSize}px ${SANS_STACK}`;
      const valLines = wrapCanvasText(ctx, kpi.value, kpiW - 56, 2);
      drawLines(
        ctx,
        valLines,
        x + 28,
        Math.max(afterLabelY + 18, y + 98),
        kpi.fontSize + 10
      );
    }
  });

  // 5. Executive Summary Highlight Box
  const sumX = 96;
  const sumY = 1018;
  const sumW = 888;
  const sumH = 486;

  drawRoundedRectPath(ctx, sumX, sumY, sumW, sumH, 26);
  ctx.fillStyle = '#f5faff';
  ctx.fill();
  ctx.strokeStyle = '#d6e4f2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left ocean accent bar
  ctx.save();
  drawRoundedRectPath(ctx, sumX, sumY, sumW, sumH, 26);
  ctx.clip();
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(sumX, sumY, 12, sumH);
  ctx.restore();

  ctx.fillStyle = '#0369a1';
  ctx.font = `700 20px ${SANS_STACK}`;
  ctx.textBaseline = 'top';
  const execHeadingLines = wrapCanvasText(
    ctx,
    cardCopy.executiveHeading.toUpperCase(),
    sumW - 96,
    2
  );
  const execBodyStartY = drawLines(
    ctx,
    execHeadingLines,
    sumX + 44,
    sumY + 38,
    28
  );

  ctx.fillStyle = '#0c2340';
  ctx.font = `500 30px ${SANS_STACK}`;
  const execLines = wrapCanvasText(
    ctx,
    executiveHighlight,
    sumW - 96,
    7
  );
  drawLines(ctx, execLines, sumX + 44, execBodyStartY + 22, 45);

  ctx.fillStyle = '#0284c7';
  ctx.font = `italic 600 22px ${SERIF_STACK}`;
  ctx.fillText(`“${BRAND_MOTTO}”`, sumX + 44, sumY + sumH - 52);

  // 6. High-Contrast Footer Independence & Safety Disclaimer + Site URL
  const footX = 96;
  const footY = 1538;
  const footW = 888;
  const footH = 266;

  drawRoundedRectPath(ctx, footX, footY, footW, footH, 24);
  ctx.fillStyle = '#0b1f3a';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Gold INDEPENDENT badge
  ctx.font = `800 18px ${SANS_STACK}`;
  const badgeText = cardCopy.independentBadge;
  const badgeW = ctx.measureText(badgeText).width + 34;
  drawRoundedRectPath(ctx, footX + 36, footY + 28, badgeW, 38, 19);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.fillStyle = '#0b1f3a';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, footX + 53, footY + 48);

  // Short disclaimer text
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `500 23px ${SANS_STACK}`;
  const discLines = wrapCanvasText(ctx, cardCopy.disclaimer, footW - 72, 3);
  drawLines(ctx, discLines, footX + 36, footY + 84, 33);

  // Subtle divider line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(footX + 36, footY + 198);
  ctx.lineTo(footX + footW - 36, footY + 198);
  ctx.stroke();

  // Site URL + Motto row
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `700 25px ${SANS_STACK}`;
  ctx.fillText(displayHost, footX + 36, footY + 232);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde68a';
  ctx.font = `600 21px ${SERIF_STACK}`;
  ctx.fillText(BRAND_MOTTO, footX + footW - 36, footY + 232);
  ctx.textAlign = 'left';

  return canvasToPngFile(canvas);
}

function triggerFileDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5000);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Generates the 1080×1920 PNG card and shares it via the Web Share API when
 * file sharing is supported (mobile), otherwise downloads the PNG and copies
 * the localized Instagram caption (including shareUrl) to the clipboard.
 */
export async function shareCommunityReportToInstagram(
  summary: CommunityReportSummary,
  language: SupportedLanguage,
  shareUrl?: string
): Promise<InstagramShareOutcome> {
  const siteHost = getDisplaySiteHost(
    typeof window !== 'undefined' ? window.location.host : ''
  );
  const cardCopy = getInstagramCardCopy(language);
  const primaryIssueLabel = summary.stats.topCategory
    ? getCategoryLabel(summary.stats.topCategory, language)
    : cardCopy.noneYet;

  const caption = buildInstagramCaption({
    language,
    totalComplaints: summary.stats.totalComplaints,
    primaryIssueLabel,
    dateRangeLabel: summary.stats.dateRangeLabel,
    siteHost,
    shareUrl,
  });

  const file = await renderInstagramStoryFile(summary, language, siteHost);

  const canCheck =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  let sharePayload: ShareData | null = null;
  if (canCheck) {
    const withUrl: ShareData = shareUrl
      ? { files: [file], title: summary.report.title, text: caption, url: shareUrl }
      : { files: [file], title: summary.report.title, text: caption };
    const withoutUrl: ShareData = {
      files: [file],
      title: summary.report.title,
      text: caption,
    };

    try {
      if (navigator.canShare(withUrl)) {
        sharePayload = withUrl;
      } else if (navigator.canShare(withoutUrl)) {
        sharePayload = withoutUrl;
      }
    } catch {
      try {
        if (navigator.canShare({ files: [file] })) {
          sharePayload = withoutUrl;
        }
      } catch {
        sharePayload = null;
      }
    }
  }

  if (sharePayload) {
    try {
      await navigator.share(sharePayload);
      return { method: 'web-share' };
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'name' in err &&
        (err as { name?: unknown }).name === 'AbortError'
      ) {
        return { method: 'cancelled' };
      }
      // Fall through cleanly to download + clipboard on non-abort share failures
    }
  }

  triggerFileDownload(file);
  const captionCopied = await copyTextToClipboard(caption);
  return { method: 'download', captionCopied };
}
