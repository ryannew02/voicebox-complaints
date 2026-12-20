export interface ShareReportParams {
  days: 7 | 30;
  timeframe: '7d' | '30d';
  language: 'en' | 'pt' | 'es';
}

export interface ReportOpenGraphData {
  title: string;
  description: string;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  imageType: string;
  imageAlt: string;
  canonicalUrl: string;
  siteName: string;
  locale: string;
}

export function escapeHtmlAttr(value: unknown): string;

export function normalizeShareLanguage(raw?: unknown): 'en' | 'pt' | 'es';

export function parseShareReportParams(
  query?: Record<string, unknown>
): ShareReportParams;

export function resolvePublicBaseUrl(hostOrOrigin?: string): string;

export function buildShareReportUrl(input?: {
  baseUrl?: string;
  timeframe?: 'all' | '7d' | '30d';
  language?: 'en' | 'pt' | 'es';
}): string;

export function localizeCategoryName(
  category: string,
  language?: 'en' | 'pt' | 'es'
): string;

export function buildReportOpenGraphData(input?: {
  summary?: {
    stats?: {
      totalComplaints?: number;
      topCategory?: string | null;
      dateRangeLabel?: string;
    };
    report?: {
      executiveSummary?: string;
    };
  } | null;
  language?: 'en' | 'pt' | 'es';
  days?: number;
  baseUrl?: string;
}): ReportOpenGraphData;

export function buildSocialShareSummary(input?: {
  summary?: {
    stats?: {
      totalComplaints?: number;
      topCategory?: string | null;
    };
    report?: {
      executiveSummary?: string;
    };
  } | null;
  language?: 'en' | 'pt' | 'es';
  primaryIssueLabel?: string;
}): string;

export function renderOpenGraphTags(ogData: ReportOpenGraphData): string;

export function injectOpenGraphMeta(
  htmlTemplate: string,
  ogData: ReportOpenGraphData
): string;
