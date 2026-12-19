export const COMPLAINT_CATEGORIES = [
  'Water Outage',
  'Low Water Pressure',
  'Water Leaks & Burst Pipes',
  'Water Quality',
  'Sewage & Wastewater',
  'Water Billing & Metering',
  'Water Customer Service',
  'Other Water Issue',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export type SupportedLanguage = 'en' | 'pt' | 'es';

export const SUPPORTED_LANGUAGES: readonly {
  code: SupportedLanguage;
  label: string;
  shortLabel: string;
}[] = [
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'pt', label: 'Português', shortLabel: 'PT' },
  { code: 'es', label: 'Español', shortLabel: 'ES' },
] as const;

export type CategoryTone =
  | 'ocean'
  | 'aqua'
  | 'teal'
  | 'amber'
  | 'indigo'
  | 'coral'
  | 'slate'
  | 'sky';

export interface CategoryMeta {
  value: ComplaintCategory;
  tone: CategoryTone;
}

export const CATEGORY_METADATA: readonly CategoryMeta[] = [
  { value: 'Water Outage', tone: 'ocean' },
  { value: 'Low Water Pressure', tone: 'sky' },
  { value: 'Water Leaks & Burst Pipes', tone: 'aqua' },
  { value: 'Water Quality', tone: 'teal' },
  { value: 'Sewage & Wastewater', tone: 'amber' },
  { value: 'Water Billing & Metering', tone: 'indigo' },
  { value: 'Water Customer Service', tone: 'coral' },
  { value: 'Other Water Issue', tone: 'slate' },
] as const;

export function getCategoryTone(category: string): CategoryTone {
  const found = CATEGORY_METADATA.find((c) => c.value === category);
  if (found) return found.tone;
  switch (category) {
    case 'Leaks & Pipe Damage':
      return 'aqua';
    case 'Sewage & Sanitation':
      return 'amber';
    case 'Billing & Metering':
    case 'Billing':
      return 'indigo';
    case 'Customer Service':
    case 'Service':
      return 'coral';
    default:
      return 'ocean';
  }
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
  CATEGORIES_MAX: 8,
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

export interface Complaint {
  id: string;
  categories: string[];
  details: string;
  legacyTitle?: string;
  media: ComplaintMediaMeta[];
  authorName: string;
  isAnonymous: boolean;
  createdAt: Date | null;
}

export interface NewComplaintInput {
  categories: ComplaintCategory[];
  details: string;
  media: PreparedMediaFile[];
  authorName: string;
  isAnonymous: boolean;
  honeypot: string;
}

export interface CreateComplaintResult {
  id: string;
  deleteCode: string;
}

export interface ReportCategoryStat {
  category: string;
  count: number;
  percentage: number;
}

export interface CommunityReportSummary {
  generatedAt: string;
  language: SupportedLanguage;
  engine: 'gemini' | 'ondaclara-analytics';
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
  };
  plainTextReport: string;
}

export interface DecodedVoiceReport {
  categories: ComplaintCategory[];
  details: string;
  engine: 'gemini' | 'ondaclara-nlp';
}
