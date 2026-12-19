import { type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  COMPLAINT_CATEGORIES,
  VALIDATION,
  type Complaint,
  type ComplaintCategory,
  type ComplaintMediaMeta,
  type NewComplaintInput,
} from './types';
import { base64ChunksToBlobUrl } from './utils/mediaUpload';

const COMPLAINTS_COLLECTION = 'complaints';
const MEDIA_CHUNKS_SUBCOLLECTION = 'mediaChunks';

function isValidCategory(value: unknown): value is ComplaintCategory {
  return (
    typeof value === 'string' &&
    (COMPLAINT_CATEGORIES as readonly string[]).includes(value)
  );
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
  const complaintsQuery = query(
    collection(db, COMPLAINTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    complaintsQuery,
    (snapshot) => {
      const items: Complaint[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawCreatedAt = data.createdAt;
        let createdAt: Date | null = null;
        if (rawCreatedAt instanceof Timestamp) {
          createdAt = rawCreatedAt.toDate();
        } else if (
          rawCreatedAt &&
          typeof rawCreatedAt === 'object' &&
          'seconds' in rawCreatedAt &&
          typeof (rawCreatedAt as { seconds: unknown }).seconds === 'number'
        ) {
          createdAt = new Date(
            (rawCreatedAt as { seconds: number }).seconds * 1000
          );
        }

        let categories: string[] = [];
        if (Array.isArray(data.categories)) {
          categories = data.categories.filter(
            (c): c is string => typeof c === 'string' && c.trim().length > 0
          );
        } else if (typeof data.category === 'string' && data.category.trim()) {
          categories = [data.category.trim()];
        }
        if (categories.length === 0) {
          categories = ['Other'];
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

        return {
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
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
          createdAt,
        };
      });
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
}

export async function createComplaint(
  input: NewComplaintInput,
  user: User,
  onProgress?: (completed: number, total: number) => void
): Promise<string> {
  const uniqueCategories = Array.from(new Set(input.categories)).filter(
    isValidCategory
  );
  if (
    uniqueCategories.length < VALIDATION.CATEGORIES_MIN ||
    uniqueCategories.length > VALIDATION.CATEGORIES_MAX
  ) {
    throw new Error('Please select at least one category for your complaint.');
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

  const isAnonymous = Boolean(input.isAnonymous);
  const rawAuthor = isAnonymous
    ? 'Anonymous'
    : input.authorName.trim() || user.displayName?.trim() || 'Community Member';
  const authorName = rawAuthor.slice(0, VALIDATION.AUTHOR_MAX);

  const mediaMetas: ComplaintMediaMeta[] = input.media.map((file) => ({
    id: file.id,
    kind: file.kind,
    mimeType: file.mimeType,
    fileName: file.fileName.slice(0, VALIDATION.MEDIA_FILENAME_MAX),
    sizeBytes: file.sizeBytes,
    chunkCount: file.chunks.length,
  }));

  const complaintRef = doc(collection(db, COMPLAINTS_COLLECTION));
  const complaintId = complaintRef.id;

  const totalChunks = input.media.reduce((sum, f) => sum + f.chunks.length, 0);
  const totalSteps = 1 + totalChunks;
  let completedSteps = 0;

  try {
    await setDoc(complaintRef, {
      categories: uniqueCategories,
      details,
      media: mediaMetas,
      authorName,
      isAnonymous,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
    });
    completedSteps += 1;
    onProgress?.(completedSteps, totalSteps);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, COMPLAINTS_COLLECTION);
  }

  const writtenChunkRefs: ReturnType<typeof doc>[] = [];
  const chunkTasks: Array<{
    mediaId: string;
    chunkIndex: number;
    data: string;
  }> = [];

  for (const file of input.media) {
    file.chunks.forEach((chunkData, idx) => {
      chunkTasks.push({
        mediaId: file.id,
        chunkIndex: idx,
        data: chunkData,
      });
    });
  }

  try {
    const BATCH_CONCURRENCY = 4;
    for (let i = 0; i < chunkTasks.length; i += BATCH_CONCURRENCY) {
      const slice = chunkTasks.slice(i, i + BATCH_CONCURRENCY);
      await Promise.all(
        slice.map(async (task) => {
          const chunkId = `${task.mediaId}_${task.chunkIndex}`;
          const chunkRef = doc(
            db,
            COMPLAINTS_COLLECTION,
            complaintId,
            MEDIA_CHUNKS_SUBCOLLECTION,
            chunkId
          );
          await setDoc(chunkRef, {
            complaintId,
            mediaId: task.mediaId,
            chunkIndex: task.chunkIndex,
            data: task.data,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
          });
          writtenChunkRefs.push(chunkRef);
          completedSteps += 1;
          onProgress?.(completedSteps, totalSteps);
        })
      );
    }
    return complaintId;
  } catch (err) {
    // Clean up partially uploaded chunks and parent complaint so no broken record remains.
    await Promise.allSettled(writtenChunkRefs.map((ref) => deleteDoc(ref)));
    await deleteDoc(complaintRef).catch(() => undefined);
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `${COMPLAINTS_COLLECTION}/${complaintId}/${MEDIA_CHUNKS_SUBCOLLECTION}`
    );
  }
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
  const chunksCol = collection(
    db,
    COMPLAINTS_COLLECTION,
    complaintId,
    MEDIA_CHUNKS_SUBCOLLECTION
  );

  const unsub = onSnapshot(
    chunksCol,
    (snapshot) => {
      const byMedia = new Map<string, Array<{ index: number; data: string }>>();
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        if (
          typeof d.mediaId === 'string' &&
          typeof d.chunkIndex === 'number' &&
          typeof d.data === 'string'
        ) {
          const arr = byMedia.get(d.mediaId) ?? [];
          arr.push({ index: d.chunkIndex, data: d.data });
          byMedia.set(d.mediaId, arr);
        }
      }

      const items: LoadedMediaItem[] = mediaList.map((meta) => {
        const existingUrl = createdUrls.get(meta.id);
        if (existingUrl) {
          return { meta, url: existingUrl, ready: true };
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
      onError?.(
        err instanceof Error ? err.message : 'Unable to load media attachments.'
      );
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

export async function deleteComplaint(complaintId: string): Promise<void> {
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;
  try {
    const chunksSnap = await getDocs(
      collection(
        db,
        COMPLAINTS_COLLECTION,
        complaintId,
        MEDIA_CHUNKS_SUBCOLLECTION
      )
    );
    if (!chunksSnap.empty) {
      await Promise.all(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
    }
    await deleteDoc(doc(db, COMPLAINTS_COLLECTION, complaintId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
