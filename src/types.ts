export const COMPLAINT_CATEGORIES = [
  'Water Outage',
  'Leaks & Pipe Damage',
  'Water Quality',
  'Sewage & Sanitation',
  'Billing & Metering',
  'Customer Service',
  'Street & Sidewalk Repair',
  'Other',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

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
  description: string;
  tone: CategoryTone;
}

export const CATEGORY_METADATA: readonly CategoryMeta[] = [
  {
    value: 'Water Outage',
    description: 'No water, low pressure, or unscheduled shutoffs',
    tone: 'ocean',
  },
  {
    value: 'Leaks & Pipe Damage',
    description: 'Burst mains, street leaks, or broken connections',
    tone: 'aqua',
  },
  {
    value: 'Water Quality',
    description: 'Discoloration, odor, sediment, or taste concerns',
    tone: 'teal',
  },
  {
    value: 'Sewage & Sanitation',
    description: 'Backups, overflows, or drainage blockages',
    tone: 'amber',
  },
  {
    value: 'Billing & Metering',
    description: 'Overcharges, meter errors, or disputed invoices',
    tone: 'indigo',
  },
  {
    value: 'Customer Service',
    description: 'Delayed repairs, missed appointments, or poor support',
    tone: 'coral',
  },
  {
    value: 'Street & Sidewalk Repair',
    description: 'Unfinished pavement or trench restoration after work',
    tone: 'slate',
  },
  {
    value: 'Other',
    description: 'Any other water or public utility concern',
    tone: 'sky',
  },
] as const;

export function getCategoryTone(category: string): CategoryTone {
  const found = CATEGORY_METADATA.find((c) => c.value === category);
  if (found) return found.tone;
  switch (category) {
    case 'Service':
      return 'coral';
    case 'Billing':
      return 'indigo';
    case 'Facilities':
      return 'slate';
    case 'Product':
      return 'teal';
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
