import {
  BRAND_MOTTO,
  DEFAULT_SITE_HOST,
  extractExecutiveHighlight,
  getDisplaySiteHost,
} from './instagramShareHelpers.js';

const VALID_LANGUAGES = new Set(['en', 'pt', 'es']);

const CATEGORY_LABELS = {
  'Water Outage': {
    en: 'Water Outage',
    pt: 'Falta de Água',
    es: 'Corte de Agua',
  },
  'Low Water Pressure': {
    en: 'Low Water Pressure',
    pt: 'Baixa Pressão de Água',
    es: 'Baja Presión de Agua',
  },
  'Water Quality': {
    en: 'Water Quality',
    pt: 'Qualidade da Água',
    es: 'Calidad del Agua',
  },
  'Other Water Issue': {
    en: 'Other Water Issue',
    pt: 'Outro Problema Hídrico',
    es: 'Otro Problema de Agua',
  },
};

export function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function normalizeShareLanguage(raw) {
  const cleaned = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return VALID_LANGUAGES.has(cleaned) ? cleaned : 'en';
}

export function parseShareReportParams(query = {}) {
  const rawLang = Array.isArray(query.lang) ? query.lang[0] : query.lang;
  const rawDays = Array.isArray(query.days) ? query.days[0] : query.days;
  const language = normalizeShareLanguage(rawLang);
  const daysNum = Number(rawDays);
  const days = daysNum === 7 ? 7 : 30;
  const timeframe = days === 7 ? '7d' : '30d';
  return { days, timeframe, language };
}

/**
 * Strictly allowlists safe production hostnames and defaults localhost /
 * unexpected host headers to https://ondaclara-water.cloud.run.
 */
export function resolvePublicBaseUrl(hostOrOrigin) {
  const candidate = getDisplaySiteHost(hostOrOrigin).toLowerCase();
  if (
    candidate === DEFAULT_SITE_HOST ||
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.run\.app$/.test(candidate)
  ) {
    return `https://${candidate}`;
  }
  return `https://${DEFAULT_SITE_HOST}`;
}

export function buildShareReportUrl({
  baseUrl = `https://${DEFAULT_SITE_HOST}`,
  timeframe = '30d',
  language = 'en',
} = {}) {
  const lang = normalizeShareLanguage(language);
  const days = timeframe === '7d' ? 7 : 30;
  const base = resolvePublicBaseUrl(baseUrl);
  return `${base}/report?days=${days}&lang=${lang}`;
}

export function localizeCategoryName(category, language = 'en') {
  const lang = normalizeShareLanguage(language);
  const entry = CATEGORY_LABELS[category];
  if (entry) return entry[lang];
  return typeof category === 'string' ? category : '';
}

function getDefaultDescription(language, days) {
  if (language === 'pt') {
    return `Resumo comunitário independente dos relatos de água dos últimos ${days} dias em nome dos moradores. ${BRAND_MOTTO}`;
  }
  if (language === 'es') {
    return `Resumen comunitario independiente de los reportes de agua de los últimos ${days} días en nombre de los residentes. ${BRAND_MOTTO}`;
  }
  return `Independent community summary of resident water reports from the last ${days} days. ${BRAND_MOTTO}`;
}

function getDefaultImageAlt(language) {
  if (language === 'pt') {
    return 'OndaClara — Resumo Comunitário do Serviço de Água';
  }
  if (language === 'es') {
    return 'OndaClara — Resumen Comunitario del Servicio de Agua';
  }
  return 'OndaClara — Community Water Service Summary';
}

export function buildReportOpenGraphData({
  summary = null,
  language = 'en',
  days = 30,
  baseUrl = `https://${DEFAULT_SITE_HOST}`,
} = {}) {
  const lang = normalizeShareLanguage(language);
  const safeDays = days === 7 ? 7 : 30;
  const base = resolvePublicBaseUrl(baseUrl);
  const total =
    typeof summary?.stats?.totalComplaints === 'number' &&
    Number.isFinite(summary.stats.totalComplaints)
      ? Math.max(0, Math.floor(summary.stats.totalComplaints))
      : 0;
  const topCategoryRaw = summary?.stats?.topCategory || null;
  const topCategory = topCategoryRaw
    ? localizeCategoryName(topCategoryRaw, lang)
    : '';
  const windowLabel =
    typeof summary?.stats?.dateRangeLabel === 'string'
      ? summary.stats.dateRangeLabel.trim()
      : '';

  let title;
  if (total > 0) {
    const issueSuffix = topCategory ? ` (${topCategory})` : '';
    if (lang === 'pt') {
      const word = total === 1 ? 'Relato de Moradores' : 'Relatos de Moradores';
      title = `Relatório Comunitário de Água OndaClara — ${total} ${word}${issueSuffix}`;
    } else if (lang === 'es') {
      const word = total === 1 ? 'Reporte de Residentes' : 'Reportes de Residentes';
      title = `Informe Comunitario de Agua OndaClara — ${total} ${word}${issueSuffix}`;
    } else {
      const word = total === 1 ? 'Resident Report' : 'Resident Reports';
      title = `OndaClara Community Water Report — ${total} ${word}${issueSuffix}`;
    }
  } else if (lang === 'pt') {
    title = `Relatório Comunitário de Água OndaClara — ${BRAND_MOTTO}`;
  } else if (lang === 'es') {
    title = `Informe Comunitario de Agua OndaClara — ${BRAND_MOTTO}`;
  } else {
    title = `OndaClara Community Water Report — ${BRAND_MOTTO}`;
  }

  let description = getDefaultDescription(lang, safeDays);
  const execText = summary?.report?.executiveSummary;
  if (total > 0 && typeof execText === 'string' && execText.trim()) {
    const snippet = extractExecutiveHighlight(execText, {
      maxSentences: 2,
      maxChars: 260,
    });
    if (snippet) {
      description =
        windowLabel && !snippet.includes(windowLabel)
          ? `${snippet} (${windowLabel})`
          : snippet;
    }
  }

  const locale = lang === 'pt' ? 'pt_BR' : lang === 'es' ? 'es_ES' : 'en_US';

  return {
    title,
    description,
    imageUrl: `${base}/og-report-${lang}.png`,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    imageAlt: getDefaultImageAlt(lang),
    canonicalUrl: `${base}/report?days=${safeDays}&lang=${lang}`,
    siteName: 'OndaClara',
    locale,
  };
}

/**
 * Concise 1–2 sentence localized message for WhatsApp, X, and Email sharing.
 */
export function buildSocialShareSummary({
  summary = null,
  language = 'en',
  primaryIssueLabel = '',
} = {}) {
  const lang = normalizeShareLanguage(language);
  const total =
    typeof summary?.stats?.totalComplaints === 'number' &&
    Number.isFinite(summary.stats.totalComplaints)
      ? Math.max(0, Math.floor(summary.stats.totalComplaints))
      : 0;
  const issue =
    (typeof primaryIssueLabel === 'string' && primaryIssueLabel.trim()) ||
    (summary?.stats?.topCategory
      ? localizeCategoryName(summary.stats.topCategory, lang)
      : '');
  const issueSuffix = issue ? ` (${issue})` : '';

  let headline;
  if (lang === 'pt') {
    const word = total === 1 ? 'relato de moradores' : 'relatos de moradores';
    headline = `Relatório Comunitário de Água OndaClara — ${total} ${word}${issueSuffix}.`;
  } else if (lang === 'es') {
    const word = total === 1 ? 'reporte de residentes' : 'reportes de residentes';
    headline = `Informe Comunitario de Agua OndaClara — ${total} ${word}${issueSuffix}.`;
  } else {
    const word = total === 1 ? 'resident report' : 'resident reports';
    headline = `OndaClara Community Water Report — ${total} ${word}${issueSuffix}.`;
  }

  const snippet = extractExecutiveHighlight(summary?.report?.executiveSummary, {
    maxSentences: 1,
    maxChars: 140,
  });

  return snippet ? `${headline} ${snippet}` : headline;
}

export function renderOpenGraphTags(ogData) {
  const title = escapeHtmlAttr(ogData.title);
  const description = escapeHtmlAttr(ogData.description);
  const imageUrl = escapeHtmlAttr(ogData.imageUrl);
  const imageAlt = escapeHtmlAttr(ogData.imageAlt);
  const canonicalUrl = escapeHtmlAttr(ogData.canonicalUrl);
  const siteName = escapeHtmlAttr(ogData.siteName || 'OndaClara');
  const locale = escapeHtmlAttr(ogData.locale || 'en_US');
  const width = escapeHtmlAttr(ogData.imageWidth || 1200);
  const height = escapeHtmlAttr(ogData.imageHeight || 630);
  const imageType = escapeHtmlAttr(ogData.imageType || 'image/png');

  return [
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${canonicalUrl}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${siteName}" />`,
    `<meta property="og:locale" content="${locale}" />`,
    `<meta property="og:url" content="${canonicalUrl}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${imageUrl}" />`,
    `<meta property="og:image:type" content="${imageType}" />`,
    `<meta property="og:image:width" content="${width}" />`,
    `<meta property="og:image:height" content="${height}" />`,
    `<meta property="og:image:alt" content="${imageAlt}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${imageUrl}" />`,
  ].join('\n    ');
}

export function injectOpenGraphMeta(htmlTemplate, ogData) {
  const safeTitle = escapeHtmlAttr(ogData.title);
  const metaBlock = `<!-- OG_META_START -->\n    ${renderOpenGraphTags(ogData)}\n    <!-- OG_META_END -->`;

  let output = String(htmlTemplate ?? '').replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${safeTitle}</title>`
  );

  const markerRegex = /<!--\s*OG_META_START\s*-->[\s\S]*?<!--\s*OG_META_END\s*-->/i;
  if (markerRegex.test(output)) {
    output = output.replace(markerRegex, () => metaBlock);
  } else if (/<\/head>/i.test(output)) {
    output = output.replace(/<\/head>/i, () => `    ${metaBlock}\n  </head>`);
  }
  return output;
}
