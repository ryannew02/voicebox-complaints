export const COMPLAINT_CATEGORIES = [
  'Water Outage',
  'Low Water Pressure',
  'Water Quality',
  'Other Water Issue',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export type SupportedLanguage = 'en' | 'pt' | 'es';

export const SUPPORTED_LANGUAGES: readonly {
  code: SupportedLanguage;
  label: string;
  shortLabel: string;
  bcp47: string;
}[] = [
  { code: 'en', label: 'English', shortLabel: 'EN', bcp47: 'en-US' },
  { code: 'pt', label: 'Português', shortLabel: 'PT', bcp47: 'pt-BR' },
  { code: 'es', label: 'Español', shortLabel: 'ES', bcp47: 'es-ES' },
] as const;

export type CategoryTone = 'ocean' | 'sky' | 'amber' | 'teal';

export interface CategoryMeta {
  value: ComplaintCategory;
  tone: CategoryTone;
}

export const CATEGORY_METADATA: readonly CategoryMeta[] = [
  { value: 'Water Outage', tone: 'ocean' },
  { value: 'Low Water Pressure', tone: 'sky' },
  { value: 'Water Quality', tone: 'amber' },
  { value: 'Other Water Issue', tone: 'teal' },
] as const;

export function getCategoryTone(category: string): CategoryTone {
  const found = CATEGORY_METADATA.find((c) => c.value === category);
  if (found) return found.tone;
  return 'teal';
}

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const ALLOWED_MEDIA_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
] as const;

export const VALIDATION = {
  CATEGORIES_MIN: 1,
  CATEGORIES_MAX: 4,
  DETAILS_MAX: 2000,
  AUTHOR_MIN: 1,
  AUTHOR_MAX: 60,
  MEDIA_MAX_FILES: 4,
  MEDIA_MAX_TOTAL_BYTES: 10 * 1024 * 1024, // 10 MB total media per post
  MEDIA_FILENAME_MAX: 120,
  IMAGE_MAX_RAW_BYTES: 15 * 1024 * 1024,
  VIDEO_MAX_BYTES: 10 * 1024 * 1024,
} as const;

export type MediaKind = 'image' | 'video';

export interface ComplaintMediaMeta {
  id: string;
  kind: MediaKind;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  chunkCount: number;
}

export interface PreparedMediaFile {
  id: string;
  kind: MediaKind;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  blob: Blob;
  previewUrl: string;
}

export const REPORT_RETENTION_DAYS = 30;
export const REPORT_RETENTION_MS =
  REPORT_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export interface Complaint {
  id: string;
  categories: string[];
  details: string;
  legacyTitle?: string;
  media: ComplaintMediaMeta[];
  authorName: string;
  isAnonymous: boolean;
  /** Public upvote tally (voters themselves are server-only). */
  upvoteCount: number;
  createdAt: Date | null;
  expiresAt: Date | null;
}

export interface NewComplaintInput {
  categories: ComplaintCategory[];
  details: string;
  media: PreparedMediaFile[];
  authorName: string;
  isAnonymous: boolean;
  honeypot: string;
  language?: SupportedLanguage;
}

export interface CreateComplaintResult {
  id: string;
  expiresAt: string;
  retentionDays: number;
}

export interface ReportCategoryStat {
  category: string;
  count: number;
  percentage: number;
}

export interface CommunityReportSummary {
  generatedAt: string;
  language: SupportedLanguage;
  engine: 'gemini-user-token' | 'ondaclara-analytics';
  timeframe: 'all' | '7d' | '30d';
  stats: {
    totalComplaints: number;
    complaintsWithMedia: number;
    totalPhotos: number;
    totalVideos: number;
    dateRangeLabel: string;
    topCategory: string | null;
    categoryBreakdown: ReportCategoryStat[];
  };
  report: {
    title: string;
    recipient: string;
    executiveSummary: string;
    priorityConcerns: string[];
    residentObservations: string[];
    recommendedActions: string[];
    closingStatement: string;
    disclaimer: string;
    waterSafetyWarning: string;
  };
  plainTextReport: string;
}

export interface DecodedVoiceReport {
  categories: ComplaintCategory[];
  details: string;
  engine: 'gemini-user-token' | 'ondaclara-nlp';
}
