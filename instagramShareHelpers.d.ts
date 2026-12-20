export const INSTAGRAM_STORY_FILENAME: string;
export const DEFAULT_SITE_HOST: string;
export const BRAND_MOTTO: string;

export interface InstagramCardCopy {
  bannerKicker: string;
  statTotal: string;
  statTopIssue: string;
  statMedia: string;
  statWindow: string;
  noneYet: string;
  executiveHeading: string;
  independentBadge: string;
  disclaimer: string;
  generatedLabel: string;
}

export function getInstagramCardCopy(
  language?: 'en' | 'pt' | 'es'
): InstagramCardCopy;

export function getDisplaySiteHost(originOrHost?: string): string;

export function extractExecutiveHighlight(
  text?: string,
  options?: { maxSentences?: number; maxChars?: number }
): string;

export function buildInstagramCaption(input?: {
  language?: 'en' | 'pt' | 'es';
  totalComplaints?: number;
  primaryIssueLabel?: string;
  dateRangeLabel?: string;
  siteHost?: string;
  shareUrl?: string;
}): string;
