/**
 * Pure client- and server-safe helpers for the OndaClara Instagram Story share card
 * and localized social caption.
 */

export const INSTAGRAM_STORY_FILENAME = 'ondaclara-community-report.png';
export const DEFAULT_SITE_HOST = 'ondaclara-water.cloud.run';
export const BRAND_MOTTO = 'Sua voz, Sua comunidade.';

const CARD_COPY = {
  en: {
    bannerKicker: 'COMMUNITY WATER SERVICE SUMMARY',
    statTotal: 'Resident Reports',
    statTopIssue: 'Primary Issue',
    statMedia: 'Photo/Video Proof',
    statWindow: 'Reporting Window',
    noneYet: 'None yet',
    executiveHeading: 'Executive Summary on Behalf of Residents',
    independentBadge: 'INDEPENDENT',
    disclaimer:
      'Independent community-run platform — not affiliated with SABESP. Community reports are not laboratory water tests.',
    generatedLabel: 'Generated',
  },
  pt: {
    bannerKicker: 'RESUMO COMUNITÁRIO DO SERVIÇO DE ÁGUA',
    statTotal: 'Relatos de Moradores',
    statTopIssue: 'Problema Principal',
    statMedia: 'Provas em Foto/Vídeo',
    statWindow: 'Janela de Relatos',
    noneYet: 'Nenhum ainda',
    executiveHeading: 'Resumo Executivo em Nome dos Moradores',
    independentBadge: 'INDEPENDENTE',
    disclaimer:
      'Plataforma comunitária independente — sem vínculo com a SABESP. Relatos comunitários não são testes laboratoriais de água.',
    generatedLabel: 'Gerado em',
  },
  es: {
    bannerKicker: 'RESUMEN COMUNITARIO DEL SERVICIO DE AGUA',
    statTotal: 'Reportes de Residentes',
    statTopIssue: 'Problema Principal',
    statMedia: 'Pruebas Foto/Video',
    statWindow: 'Ventana de Reportes',
    noneYet: 'Ninguno aún',
    executiveHeading: 'Resumen Ejecutivo en Nombre de los Residentes',
    independentBadge: 'INDEPENDIENTE',
    disclaimer:
      'Plataforma comunitaria independiente — sin afiliación con SABESP. Los reportes comunitarios no son pruebas de laboratorio del agua.',
    generatedLabel: 'Generado',
  },
};

export function getInstagramCardCopy(language = 'en') {
  if (language === 'pt' || language === 'es' || language === 'en') {
    return CARD_COPY[language];
  }
  return CARD_COPY.en;
}

/**
 * Strips protocol/path and falls back to the public production host on localhost
 * so downloaded Story cards and captions never show a dev URL.
 */
export function getDisplaySiteHost(originOrHost) {
  if (typeof originOrHost !== 'string') return DEFAULT_SITE_HOST;
  const cleaned = originOrHost
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .trim();
  if (
    !cleaned ||
    /^localhost(:\d+)?$/i.test(cleaned) ||
    /^127\.0\.0\.1(:\d+)?$/i.test(cleaned)
  ) {
    return DEFAULT_SITE_HOST;
  }
  return cleaned;
}

function truncateAtWordBoundary(text, maxChars) {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, Math.max(1, maxChars - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed =
    lastSpace > maxChars * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[,;:\s]+$/g, '')}…`;
}

/**
 * Picks up to 3 concise sentences from the Executive Summary that fit cleanly
 * inside the Story card body, truncating at a word boundary when needed.
 */
export function extractExecutiveHighlight(
  text,
  { maxSentences = 3, maxChars = 340 } = {}
) {
  if (typeof text !== 'string') return '';
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) {
    return truncateAtWordBoundary(normalized, maxChars);
  }

  let selected = '';
  let count = 0;
  for (const sentence of sentences) {
    if (count >= maxSentences) break;
    const candidate = selected ? `${selected} ${sentence}` : sentence;
    if (candidate.length <= maxChars) {
      selected = candidate;
      count += 1;
    } else if (count === 0) {
      return truncateAtWordBoundary(sentence, maxChars);
    } else {
      break;
    }
  }

  return selected || truncateAtWordBoundary(normalized, maxChars);
}

/**
 * Builds a localized social media caption for Instagram Stories/Feed.
 */
export function buildInstagramCaption({
  language = 'en',
  totalComplaints = 0,
  primaryIssueLabel = '',
  dateRangeLabel = '',
  siteHost = DEFAULT_SITE_HOST,
  shareUrl = '',
} = {}) {
  const safeCount =
    typeof totalComplaints === 'number' && Number.isFinite(totalComplaints)
      ? Math.max(0, Math.floor(totalComplaints))
      : 0;
  const copy = getInstagramCardCopy(language);
  const issue =
    typeof primaryIssueLabel === 'string' && primaryIssueLabel.trim()
      ? primaryIssueLabel.trim()
      : copy.noneYet;
  const windowLabel =
    typeof dateRangeLabel === 'string' && dateRangeLabel.trim()
      ? dateRangeLabel.trim()
      : '';
  const host = getDisplaySiteHost(siteHost);
  const url =
    typeof shareUrl === 'string' && /^https?:\/\//i.test(shareUrl.trim())
      ? shareUrl.trim()
      : `https://${host}`;

  if (language === 'pt') {
    const reportsWord = safeCount === 1 ? 'relato' : 'relatos';
    const windowLine = windowLabel ? ` (${windowLabel})` : '';
    return [
      `💧 Resumo Comunitário de Água — OndaClara`,
      `${safeCount} ${reportsWord} de moradores${windowLine}.`,
      `Principal problema: ${issue}.`,
      ``,
      `Veja os relatos ou registre o seu: ${url}`,
      `Plataforma independente — sem vínculo com a SABESP. "${BRAND_MOTTO}"`,
      `#OndaClara #AguaLimpa #Saneamento #DireitoAAgua #SuaVozSuaComunidade`,
    ].join('\n');
  }

  if (language === 'es') {
    const reportsWord = safeCount === 1 ? 'reporte' : 'reportes';
    const windowLine = windowLabel ? ` (${windowLabel})` : '';
    return [
      `💧 Resumen Comunitario del Agua — OndaClara`,
      `${safeCount} ${reportsWord} de residentes${windowLine}.`,
      `Problema principal: ${issue}.`,
      ``,
      `Consulta los reportes o envía el tuyo: ${url}`,
      `Plataforma independiente — sin afiliación con SABESP. "${BRAND_MOTTO}"`,
      `#OndaClara #AguaLimpia #Saneamiento #DerechoAlAgua #OndaClaraAgua`,
    ].join('\n');
  }

  const reportsWord = safeCount === 1 ? 'resident report' : 'resident reports';
  const windowLine = windowLabel ? ` (${windowLabel})` : '';
  return [
    `💧 Community Water Service Summary — OndaClara`,
    `${safeCount} active ${reportsWord}${windowLine}.`,
    `Primary issue: ${issue}.`,
    ``,
    `View reports or submit yours: ${url}`,
    `Independent community-run platform — not affiliated with SABESP. "${BRAND_MOTTO}"`,
    `#OndaClara #CleanWater #WaterAccess #Sanitation #AguaLimpa #Saneamento`,
  ].join('\n');
}
