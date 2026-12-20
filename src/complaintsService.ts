import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  getAppCheckToken,
  getSignedInUserIdToken,
  getUserGeminiKey,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  COMPLAINT_CATEGORIES,
  REPORT_RETENTION_DAYS,
  REPORT_RETENTION_MS,
  VALIDATION,
  type CommunityReportSummary,
  type Complaint,
  type ComplaintCategory,
  type ComplaintMediaMeta,
  type CreateComplaintResult,
  type DecodedVoiceReport,
  type NewComplaintInput,
  type SupportedLanguage,
} from './types';
import { normalizeUpvoteCount } from '../tractionRanking.js';
import { base64ChunksToBlobUrl, formatFileSize } from './utils/mediaUpload';

const COMPLAINTS_COLLECTION = 'complaints';
const MEDIA_CHUNKS_SUBCOLLECTION = 'mediaChunks';

export class DiscardedReportError extends Error {
  readonly discarded = true;
  readonly code: string;
  readonly allowedCategories: readonly string[];

  constructor(
    message: string,
    code = 'OUT_OF_SCOPE_REPORT',
    allowedCategories: readonly string[] = COMPLAINT_CATEGORIES
  ) {
    super(message);
    this.name = 'DiscardedReportError';
    this.code = code;
    this.allowedCategories = allowedCategories;
  }
}

function isValidCategory(value: unknown): value is ComplaintCategory {
  return (
    typeof value === 'string' &&
    (COMPLAINT_CATEGORIES as readonly string[]).includes(value)
  );
}

function parseFirestoreTimestamp(raw: unknown): Date | null {
  if (raw instanceof Timestamp) {
    return raw.toDate();
  }
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  if (
    raw &&
    typeof raw === 'object' &&
    'seconds' in raw &&
    typeof (raw as { seconds: unknown }).seconds === 'number'
  ) {
    return new Date((raw as { seconds: number }).seconds * 1000);
  }
  return null;
}

export function getRetentionCutoffDate(nowMs = Date.now()): Date {
  return new Date(nowMs - REPORT_RETENTION_MS);
}

export function isWithinRetentionWindow(
  createdAt: Date | null,
  expiresAt: Date | null,
  nowMs = Date.now()
): boolean {
  if (!createdAt || Number.isNaN(createdAt.getTime())) {
    return false;
  }
  if (createdAt.getTime() < nowMs - REPORT_RETENTION_MS) {
    return false;
  }
  if (expiresAt && expiresAt.getTime() <= nowMs) {
    return false;
  }
  return true;
}

function parseMediaMeta(raw: unknown): ComplaintMediaMeta[] {
  if (!Array.isArray(raw)) return [];
  const parsed: ComplaintMediaMeta[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id : '';
    const kind = obj.kind === 'image' || obj.kind === 'video' ? obj.kind : null;
    const mimeType =
      typeof obj.mimeType === 'string' &&
      (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(obj.mimeType)
        ? obj.mimeType
        : '';
    const fileName =
      typeof obj.fileName === 'string' ? obj.fileName : 'attachment';
    const sizeBytes =
      typeof obj.sizeBytes === 'number' && obj.sizeBytes > 0 ? obj.sizeBytes : 0;
    const chunkCount =
      typeof obj.chunkCount === 'number' && obj.chunkCount > 0
        ? obj.chunkCount
        : 0;

    if (id && kind && mimeType && chunkCount > 0) {
      parsed.push({ id, kind, mimeType, fileName, sizeBytes, chunkCount });
    }
  }
  return parsed.slice(0, VALIDATION.MEDIA_MAX_FILES);
}

export function subscribeToComplaints(
  onData: (complaints: Complaint[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const cutoffTimestamp = Timestamp.fromDate(getRetentionCutoffDate());
  const complaintsQuery = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('createdAt', '>=', cutoffTimestamp),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  let latestActiveItems: Complaint[] = [];

  const unsubSnapshot = onSnapshot(
    complaintsQuery,
    (snapshot) => {
      const nowMs = Date.now();
      const items: Complaint[] = [];

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        const createdAt = parseFirestoreTimestamp(data.createdAt);
        const rawExpiresAt = parseFirestoreTimestamp(data.expiresAt);
        const expiresAt =
          rawExpiresAt ??
          (createdAt
            ? new Date(createdAt.getTime() + REPORT_RETENTION_MS)
            : null);

        // Enforce strict 30-day retention window so expired reports never appear in UI
        if (!isWithinRetentionWindow(createdAt, expiresAt, nowMs)) {
          continue;
        }

        let rawCategories: string[] = [];
        if (Array.isArray(data.categories)) {
          rawCategories = data.categories.filter(
            (c): c is string => typeof c === 'string' && c.trim().length > 0
          );
        } else if (typeof data.category === 'string' && data.category.trim()) {
          rawCategories = [data.category.trim()];
        }

        // Discard any out-of-scope record that does not match one of our 4 categories
        const categories = Array.from(
          new Set(rawCategories.map((c) => c.trim()).filter(isValidCategory))
        );
        if (categories.length === 0) {
          continue;
        }

        const details =
          typeof data.details === 'string'
            ? data.details
            : typeof data.body === 'string'
              ? data.body
              : '';

        const legacyTitle =
          typeof data.title === 'string' && data.title.trim()
            ? data.title.trim()
            : undefined;

        items.push({
          id: docSnap.id,
          categories,
          details,
          legacyTitle,
          media: parseMediaMeta(data.media),
          authorName:
            typeof data.authorName === 'string' && data.authorName.trim()
              ? data.authorName
              : 'Anonymous',
          isAnonymous: Boolean(data.isAnonymous),
          upvoteCount: normalizeUpvoteCount(data.upvoteCount),
          createdAt,
          expiresAt,
        });
      }

      latestActiveItems = items;
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, COMPLAINTS_COLLECTION);
      } catch (structuredErr) {
        onError(
          structuredErr instanceof Error
            ? structuredErr.message
            : 'Unable to load complaints right now.'
        );
      }
    }
  );

  // Re-evaluate 30-day expiration every 60s so open browser tabs drop expired posts automatically
  const expirySweepTimer =
    typeof window !== 'undefined'
      ? window.setInterval(() => {
          const nowMs = Date.now();
          const stillActive = latestActiveItems.filter((item) =>
            isWithinRetentionWindow(item.createdAt, item.expiresAt, nowMs)
          );
          if (stillActive.length !== latestActiveItems.length) {
            latestActiveItems = stillActive;
            onData(stillActive);
          }
        }, 60_000)
      : null;

  return () => {
    if (expirySweepTimer !== null) {
      window.clearInterval(expirySweepTimer);
    }
    unsubSnapshot();
  };
}

export async function createComplaint(
  input: NewComplaintInput,
  onProgress?: (percent: number) => void
): Promise<CreateComplaintResult> {
  const uniqueCategories = Array.from(new Set(input.categories)).filter(
    isValidCategory
  );
  if (
    uniqueCategories.length < VALIDATION.CATEGORIES_MIN ||
    uniqueCategories.length > VALIDATION.CATEGORIES_MAX ||
    uniqueCategories.length !== new Set(input.categories).size
  ) {
    throw new DiscardedReportError(
      'OndaClara is only for water-related issues. Please share a report about a water problem.'
    );
  }

  const details = input.details.trim();
  if (details.length > VALIDATION.DETAILS_MAX) {
    throw new Error(
      `Additional details must be ${VALIDATION.DETAILS_MAX} characters or fewer.`
    );
  }

  if (input.media.length > VALIDATION.MEDIA_MAX_FILES) {
    throw new Error(
      `You can attach up to ${VALIDATION.MEDIA_MAX_FILES} photos or videos per complaint.`
    );
  }

  const totalMediaBytes = input.media.reduce((sum, f) => sum + f.sizeBytes, 0);
  if (totalMediaBytes > VALIDATION.MEDIA_MAX_TOTAL_BYTES) {
    throw new Error(
      `Total media size (${formatFileSize(totalMediaBytes)}) exceeds the ${formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)} limit per post.`
    );
  }

  const appCheckToken = await getAppCheckToken();

  const formData = new FormData();
  formData.append('categories', JSON.stringify(uniqueCategories));
  formData.append('details', details);
  formData.append('isAnonymous', String(Boolean(input.isAnonymous)));
  formData.append(
    'authorName',
    input.isAnonymous
      ? 'Anonymous'
      : input.authorName.trim().slice(0, VALIDATION.AUTHOR_MAX)
  );
  formData.append('website', input.honeypot);
  if (input.language) {
    formData.append('language', input.language);
  }

  for (const media of input.media) {
    const file = new File([media.blob], media.fileName, {
      type: media.mimeType,
    });
    formData.append('media', file);
  }

  return new Promise<CreateComplaintResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/complaints');
    if (appCheckToken) {
      xhr.setRequestHeader('X-Firebase-AppCheck', appCheckToken);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(95, Math.round((event.loaded / event.total) * 95));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      onProgress?.(100);
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
      } catch {
        parsed = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        const id = typeof parsed.id === 'string' ? parsed.id : '';
        const expiresAt =
          typeof parsed.expiresAt === 'string' && parsed.expiresAt
            ? parsed.expiresAt
            : new Date(Date.now() + REPORT_RETENTION_MS).toISOString();
        const retentionDays =
          typeof parsed.retentionDays === 'number'
            ? parsed.retentionDays
            : REPORT_RETENTION_DAYS;

        if (!id) {
          reject(new Error('Unexpected response from server. Please try again.'));
          return;
        }
        resolve({ id, expiresAt, retentionDays });
        return;
      }

      const serverErr =
        typeof parsed.error === 'string'
          ? parsed.error
          : `Could not publish complaint (HTTP ${xhr.status}).`;

      if (parsed.discarded === true) {
        reject(
          new DiscardedReportError(
            serverErr,
            typeof parsed.code === 'string'
              ? parsed.code
              : 'OUT_OF_SCOPE_REPORT',
            Array.isArray(parsed.allowedCategories)
              ? parsed.allowedCategories.filter(
                  (c): c is string => typeof c === 'string'
                )
              : COMPLAINT_CATEGORIES
          )
        );
        return;
      }

      reject(new Error(serverErr));
    };

    xhr.onerror = () => {
      reject(
        new Error('Network error while submitting your complaint. Please try again.')
      );
    };

    xhr.send(formData);
  });
}

export interface UpvoteResult {
  id: string;
  upvoted: boolean;
  upvoteCount: number;
}

async function buildSignedInHeaders(): Promise<Record<string, string>> {
  const [idToken, appCheckToken] = await Promise.all([
    getSignedInUserIdToken(),
    getAppCheckToken(),
  ]);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }
  return headers;
}

/**
 * Sets (or toggles, when `desired` is omitted) the signed-in user's upvote on a report.
 * Passing an explicit `desired` makes the call idempotent, so rapid double-clicks and
 * retries can never double-count.
 */
export async function setComplaintUpvote(
  complaintId: string,
  desired?: boolean
): Promise<UpvoteResult> {
  const headers = await buildSignedInHeaders();
  const res = await fetch(
    `/api/complaints/${encodeURIComponent(complaintId)}/upvote`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify(desired === undefined ? {} : { upvoted: desired }),
    }
  );
  const data = (await res.json().catch(() => ({}))) as Partial<UpvoteResult> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Could not update upvote (HTTP ${res.status}).`
    );
  }
  return {
    id: typeof data.id === 'string' ? data.id : complaintId,
    upvoted: Boolean(data.upvoted),
    upvoteCount: normalizeUpvoteCount(data.upvoteCount),
  };
}

/** Returns which of the given report IDs the signed-in user has already upvoted. */
export async function fetchMyUpvotedIds(ids: string[]): Promise<string[]> {
  const unique = Array.from(new Set(ids)).slice(0, 100);
  if (unique.length === 0) return [];
  const headers = await buildSignedInHeaders();
  const res = await fetch('/api/upvotes/lookup', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ids: unique }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    upvotedIds?: unknown;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Could not load your upvotes.'
    );
  }
  return Array.isArray(data.upvotedIds)
    ? data.upvotedIds.filter((id): id is string => typeof id === 'string')
    : [];
}

export async function generateCommunitySummaryReport(
  language: SupportedLanguage,
  timeframe: 'all' | '7d' | '30d'
): Promise<CommunityReportSummary> {
  const [idToken, appCheckToken] = await Promise.all([
    getSignedInUserIdToken(),
    getAppCheckToken(),
  ]);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }
  const hiddenSessionKey = getUserGeminiKey().trim();
  if (hiddenSessionKey) {
    headers['X-User-Gemini-Key'] = hiddenSessionKey;
  }

  const res = await fetch('/api/reports/summary', {
    method: 'POST',
    headers,
    body: JSON.stringify({ language, timeframe }),
  });

  const data = (await res.json().catch(() => ({}))) as
    | CommunityReportSummary
    | { error?: string };

  if (!res.ok) {
    const message =
      'error' in data && typeof data.error === 'string'
        ? data.error
        : `Could not generate report (HTTP ${res.status}).`;
    throw new Error(message);
  }

  return data as CommunityReportSummary;
}

export async function decodeVoiceTranscript(
  transcript: string,
  language: SupportedLanguage
): Promise<DecodedVoiceReport> {
  const [idToken, appCheckToken] = await Promise.all([
    getSignedInUserIdToken(),
    getAppCheckToken(),
  ]);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }
  const hiddenSessionKey = getUserGeminiKey().trim();
  if (hiddenSessionKey) {
    headers['X-User-Gemini-Key'] = hiddenSessionKey;
  }

  const res = await fetch('/api/voice/decode', {
    method: 'POST',
    headers,
    body: JSON.stringify({ transcript, language }),
  });

  const data = (await res.json().catch(() => ({}))) as
    | DecodedVoiceReport
    | {
        error?: string;
        discarded?: boolean;
        code?: string;
        allowedCategories?: string[];
      };

  if (!res.ok) {
    const message =
      'error' in data && typeof data.error === 'string'
        ? data.error
        : `Could not decode voice input (HTTP ${res.status}).`;
    if ('discarded' in data && data.discarded === true) {
      throw new DiscardedReportError(
        message,
        typeof data.code === 'string' ? data.code : 'OUT_OF_SCOPE_REPORT',
        Array.isArray(data.allowedCategories)
          ? data.allowedCategories
          : COMPLAINT_CATEGORIES
      );
    }
    throw new Error(message);
  }

  return data as DecodedVoiceReport;
}

export interface LoadedMediaItem {
  meta: ComplaintMediaMeta;
  url: string | null;
  ready: boolean;
}

export function subscribeToComplaintMedia(
  complaintId: string,
  mediaList: ComplaintMediaMeta[],
  onUpdate: (items: LoadedMediaItem[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  if (mediaList.length === 0) {
    onUpdate([]);
    return () => undefined;
  }

  const createdUrls = new Map<string, string>();
  const chunksQuery = query(
    collection(
      db,
      COMPLAINTS_COLLECTION,
      complaintId,
      MEDIA_CHUNKS_SUBCOLLECTION
    ),
    limit(50)
  );

  const unsub = onSnapshot(
    chunksQuery,
    (snapshot) => {
      const byMedia = new Map<string, Array<{ index: number; data: string }>>();
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        const mediaId = typeof d.mediaId === 'string' ? d.mediaId : '';
        const chunkIndex =
          typeof d.chunkIndex === 'number' ? d.chunkIndex : -1;
        const chunkData = typeof d.data === 'string' ? d.data : '';
        if (!mediaId || chunkIndex < 0 || !chunkData) continue;

        const list = byMedia.get(mediaId) ?? [];
        list.push({ index: chunkIndex, data: chunkData });
        byMedia.set(mediaId, list);
      }

      const items: LoadedMediaItem[] = mediaList.map((meta) => {
        if (createdUrls.has(meta.id)) {
          return {
            meta,
            url: createdUrls.get(meta.id) ?? null,
            ready: true,
          };
        }

        const chunks = byMedia.get(meta.id) ?? [];
        if (chunks.length >= meta.chunkCount) {
          chunks.sort((a, b) => a.index - b.index);
          const ordered = chunks.slice(0, meta.chunkCount).map((c) => c.data);
          try {
            const url = base64ChunksToBlobUrl(ordered, meta.mimeType);
            createdUrls.set(meta.id, url);
            return { meta, url, ready: true };
          } catch {
            return { meta, url: null, ready: false };
          }
        }

        return { meta, url: null, ready: false };
      });

      onUpdate(items);
    },
    (err) => {
      try {
        handleFirestoreError(
          err,
          OperationType.LIST,
          `${COMPLAINTS_COLLECTION}/${complaintId}/${MEDIA_CHUNKS_SUBCOLLECTION}`
        );
      } catch (structuredErr) {
        onError?.(
          structuredErr instanceof Error
            ? structuredErr.message
            : 'Unable to load media attachments.'
        );
      }
    }
  );

  return () => {
    unsub();
    for (const url of createdUrls.values()) {
      URL.revokeObjectURL(url);
    }
    createdUrls.clear();
  };
}
