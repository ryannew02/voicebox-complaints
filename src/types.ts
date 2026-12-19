export const COMPLAINT_CATEGORIES = [
  'General',
  'Service',
  'Product',
  'Facilities',
  'Billing',
  'Other',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const VALIDATION = {
  TITLE_MIN: 3,
  TITLE_MAX: 120,
  BODY_MIN: 10,
  BODY_MAX: 2000,
  AUTHOR_MIN: 1,
  AUTHOR_MAX: 60,
} as const;

export interface Complaint {
  id: string;
  title: string;
  body: string;
  category: ComplaintCategory;
  authorName: string;
  isAnonymous: boolean;
  ownerId: string;
  createdAt: Date | null;
}

export interface NewComplaintInput {
  title: string;
  body: string;
  category: ComplaintCategory;
  authorName: string;
  isAnonymous: boolean;
}
