import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initializeApp } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import multer from 'multer';
import { generateCommunityReport } from './reportSynthesizer.js';
import {
  buildReportOpenGraphData,
  injectOpenGraphMeta,
  parseShareReportParams,
  resolvePublicBaseUrl,
} from './shareMetadata.js';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_LANGUAGES,
  ALLOWED_VIDEO_MIMES,
  MAX_MEDIA_FILES,
  MAX_TOTAL_MEDIA_BYTES,
  matchesMagicBytes,
  parseAndValidateComplaintPayload,
  REPORT_RETENTION_DAYS,
  REPORT_RETENTION_MS,
  sanitizeFileName,
  validateReportRequest,
  validateUserGeminiKey,
} from './serverSecurity.js';
import { decodeVoiceComplaint } from './voiceDecoder.js';
import {
  createWhatsAppBot,
  readWhatsAppConfigFromEnv,
} from './whatsappBot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COMPLAINTS_COLLECTION = 'complaints';
const MEDIA_CHUNKS_SUBCOLLECTION = 'mediaChunks';
const LEGACY_OWNERS_COLLECTION = 'complaintOwners';
// Server-only: complaints/{id}/upvotes/{uid}. Never readable by clients (default-deny rules),
// so voters cannot be correlated across posts from public data.
const UPVOTES_SUBCOLLECTION = 'upvotes';
const COMPLAINT_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_UPVOTE_LOOKUP_IDS = 100;

const UPVOTE_RATE_LIMIT_MAX = 120;
const UPVOTE_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const CHUNK_CHAR_SIZE = 500_000;

const CREATE_RATE_LIMIT_MAX = 5;
const CREATE_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const REPORT_RATE_LIMIT_MAX = 15;
const REPORT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const REPORT_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

const DEFAULT_PURGE_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const DEFAULT_PURGE_THROTTLE_MS = 15 * 60 * 1000; // 15 minutes

function parseFirestoreDate(value) {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

/**
 * Purges expired complaint documents (createdAt older than 30 days) along with
 * their mediaChunks subcollection documents (and any legacy ownership doc).
 * Works alongside Firestore's native TTL policy on `expiresAt` to ensure
 * immediate cleanup without waiting for Firestore's 24-72h background reaper.
 */
export async function purgeExpiredComplaints(
  adminDb,
  { now = new Date(), batchSize = 50 } = {}
) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const cutoffDate = new Date(nowDate.getTime() - REPORT_RETENTION_MS);
  const cutoffTimestamp = Timestamp.fromDate(cutoffDate);

  const expiredSnap = await adminDb
    .collection(COMPLAINTS_COLLECTION)
    .where('createdAt', '<', cutoffTimestamp)
    .limit(batchSize)
    .get();

  if (!expiredSnap || expiredSnap.docs.length === 0) {
    return { purgedCount: 0, cutoffIso: cutoffDate.toISOString() };
  }

  const refsToDelete = [];
  for (const docSnap of expiredSnap.docs) {
    const complaintRef = adminDb
      .collection(COMPLAINTS_COLLECTION)
      .doc(docSnap.id);
    const chunksSnap = await complaintRef
      .collection(MEDIA_CHUNKS_SUBCOLLECTION)
      .get();

    for (const chunkDoc of chunksSnap.docs) {
      refsToDelete.push(chunkDoc.ref);
    }
    const upvotesSnap = await complaintRef
      .collection(UPVOTES_SUBCOLLECTION)
      .get();
    for (const voteDoc of upvotesSnap.docs) {
      refsToDelete.push(voteDoc.ref);
    }
    refsToDelete.push(
      adminDb.collection(LEGACY_OWNERS_COLLECTION).doc(docSnap.id)
    );
    refsToDelete.push(complaintRef);
  }

  const BATCH_LIMIT = 400;
  for (let i = 0; i < refsToDelete.length; i += BATCH_LIMIT) {
    const batch = adminDb.batch();
    for (const ref of refsToDelete.slice(i, i + BATCH_LIMIT)) {
      batch.delete(ref);
    }
    await batch.commit();
  }

  return {
    purgedCount: expiredSnap.docs.length,
    cutoffIso: cutoffDate.toISOString(),
  };
}

export function prepareMediaFile(file, runningBytes = 0) {
  const mimeType = file.mimetype;
  const isImage = ALLOWED_IMAGE_MIMES.has(mimeType);
  const isVideo = ALLOWED_VIDEO_MIMES.has(mimeType);

  if (!isImage && !isVideo) {
    return {
      ok: false,
      status: 400,
      error: `Unsupported file type "${mimeType}". Only JPG, PNG, WebP, GIF images and MP4, WebM, MOV videos are allowed.`,
    };
  }
  if (!file.buffer || file.buffer.length === 0) {
    return { ok: false, status: 400, error: 'Empty media file uploaded.' };
  }
  const totalBytes = runningBytes + file.buffer.length;
  if (totalBytes > MAX_TOTAL_MEDIA_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'Total media attachments exceed the 10 MB limit per post.',
    };
  }
  if (!matchesMagicBytes(file.buffer, mimeType)) {
    return {
      ok: false,
      status: 400,
      error: `File "${sanitizeFileName(file.originalname)}" does not match its declared ${mimeType} format.`,
    };
  }

  const mediaId = crypto.randomBytes(10).toString('hex');
  const base64 = file.buffer.toString('base64');
  const chunks = [];
  for (let i = 0; i < base64.length; i += CHUNK_CHAR_SIZE) {
    chunks.push(base64.slice(i, i + CHUNK_CHAR_SIZE));
  }

  return {
    ok: true,
    totalBytes,
    item: {
      meta: {
        id: mediaId,
        kind: isImage ? 'image' : 'video',
        mimeType,
        fileName: sanitizeFileName(file.originalname),
        sizeBytes: file.buffer.length,
        chunkCount: chunks.length,
      },
      chunks,
    },
  };
}

function createSlidingWindowLimiter(maxRequests, windowMs) {
  const store = new Map();

  const cleanup = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, timestamps] of store.entries()) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) {
        store.delete(key);
      } else {
        store.set(key, recent);
      }
    }
  }, Math.min(windowMs, 10 * 60 * 1000));
  cleanup.unref();

  return {
    consume(key) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (store.get(key) || []).filter((t) => t > cutoff);
      if (recent.length >= maxRequests) {
        store.set(key, recent);
        const retryAfterSec = Math.max(
          1,
          Math.ceil((recent[0] + windowMs - now) / 1000)
        );
        return { allowed: false, retryAfterSec, token: null };
      }
      recent.push(now);
      store.set(key, recent);
      return { allowed: true, retryAfterSec: 0, token: now };
    },
    release(key, token) {
      if (token == null) return;
      const recent = store.get(key);
      if (!recent) return;
      const idx = recent.lastIndexOf(token);
      if (idx !== -1) {
        recent.splice(idx, 1);
      }
      if (recent.length === 0) {
        store.delete(key);
      } else {
        store.set(key, recent);
      }
    },
    check(key) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (store.get(key) || []).filter((t) => t > cutoff);
      store.set(key, recent);
      if (recent.length >= maxRequests) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((recent[0] + windowMs - now) / 1000)
        );
        return { allowed: false, retryAfterSec };
      }
      return { allowed: true, retryAfterSec: 0 };
    },
  };
}

function getClientIp(req) {
  // Rely on Express trust proxy = 1 (Cloud Run appends the real client IP on the right),
  // preventing spoofed leftmost X-Forwarded-For bypasses.
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function createApp({
  adminDb,
  adminAuth,
  adminAppCheck,
  appCheckEnforced = process.env.APP_CHECK_ENFORCED === 'true',
  createRateLimitMax = CREATE_RATE_LIMIT_MAX,
  nowFn = () => new Date(),
  purgeIntervalMs = DEFAULT_PURGE_INTERVAL_MS,
  purgeThrottleMs = DEFAULT_PURGE_THROTTLE_MS,
  distDir = path.join(__dirname, 'dist'),
  whatsappConfig = readWhatsAppConfigFromEnv(),
  fetchImpl = globalThis.fetch,
} = {}) {
  const APP_CHECK_ENFORCED = Boolean(appCheckEnforced);

  const createPostLimiter = createSlidingWindowLimiter(
    createRateLimitMax,
    CREATE_RATE_LIMIT_WINDOW_MS
  );
  const reportLimiter = createSlidingWindowLimiter(
    REPORT_RATE_LIMIT_MAX,
    REPORT_RATE_LIMIT_WINDOW_MS
  );
  const voiceDecodeLimiter = createSlidingWindowLimiter(25, 60 * 60 * 1000);
  const upvoteLimiter = createSlidingWindowLimiter(
    UPVOTE_RATE_LIMIT_MAX,
    UPVOTE_RATE_LIMIT_WINDOW_MS
  );
  const reportCache = new Map();
  const ogCache = new Map();

  function clearReportCaches() {
    reportCache.clear();
    ogCache.clear();
  }

  let cachedIndexHtml = null;
  function loadIndexHtml() {
    const indexPath = path.join(distDir, 'index.html');
    if (cachedIndexHtml !== null) return cachedIndexHtml;
    try {
      cachedIndexHtml = fs.readFileSync(indexPath, 'utf8');
      return cachedIndexHtml;
    } catch {
      return '<!doctype html><html><head><title>OndaClara</title></head><body><div id="root"></div></body></html>';
    }
  }

  let lastPurgeAttemptMs = 0;
  let purgeInFlight = false;

  function triggerBackgroundPurge() {
    if (!adminDb || purgeInFlight) return;
    const currentMs = nowFn().getTime();
    if (currentMs - lastPurgeAttemptMs < purgeThrottleMs) {
      return;
    }
    lastPurgeAttemptMs = currentMs;
    purgeInFlight = true;
    purgeExpiredComplaints(adminDb, { now: new Date(currentMs) })
      .then(({ purgedCount }) => {
        if (purgedCount > 0) {
          clearReportCaches();
        }
      })
      .catch((err) => {
        console.warn('Background 30-day retention sweep warning:', err?.message || err);
      })
      .finally(() => {
        purgeInFlight = false;
      });
  }

  if (adminDb && purgeIntervalMs > 0) {
    const retentionTimer = setInterval(() => {
      triggerBackgroundPurge();
    }, purgeIntervalMs);
    retentionTimer.unref();
  }

  /**
   * Writes the public complaint doc (+ mediaChunks) with the 30-day expiry.
   * Rolls back partial writes and rethrows on failure.
   */
  async function persistComplaint({
    nowDate,
    categories,
    details,
    isAnonymous,
    authorName,
    preparedMedia,
  }) {
    const expiresAtDate = new Date(nowDate.getTime() + REPORT_RETENTION_MS);
    const complaintRef = adminDb.collection(COMPLAINTS_COLLECTION).doc();
    const complaintId = complaintRef.id;
    const createdAtTimestamp = Timestamp.fromDate(nowDate);
    const expiresAtTimestamp = Timestamp.fromDate(expiresAtDate);
    const writtenChunkRefs = [];

    try {
      const initBatch = adminDb.batch();
      initBatch.set(complaintRef, {
        categories,
        details,
        media: preparedMedia.map((m) => m.meta),
        authorName,
        isAnonymous,
        upvoteCount: 0,
        createdAt: createdAtTimestamp,
        expiresAt: expiresAtTimestamp,
      });
      await initBatch.commit();

      const allChunks = [];
      for (const item of preparedMedia) {
        item.chunks.forEach((chunkData, chunkIndex) => {
          allChunks.push({ mediaId: item.meta.id, chunkIndex, data: chunkData });
        });
      }

      const CHUNKS_PER_BATCH = 5;
      for (let i = 0; i < allChunks.length; i += CHUNKS_PER_BATCH) {
        const batch = adminDb.batch();
        for (const chunk of allChunks.slice(i, i + CHUNKS_PER_BATCH)) {
          const chunkRef = complaintRef
            .collection(MEDIA_CHUNKS_SUBCOLLECTION)
            .doc(`${chunk.mediaId}_${chunk.chunkIndex}`);
          batch.set(chunkRef, {
            complaintId,
            mediaId: chunk.mediaId,
            chunkIndex: chunk.chunkIndex,
            data: chunk.data,
            createdAt: createdAtTimestamp,
            expiresAt: expiresAtTimestamp,
          });
          writtenChunkRefs.push(chunkRef);
        }
        await batch.commit();
      }
      return { id: complaintId, expiresAtDate };
    } catch (err) {
      for (const ref of writtenChunkRefs) {
        await ref.delete().catch(() => undefined);
      }
      await complaintRef.delete().catch(() => undefined);
      throw err;
    }
  }

  async function verifyAppCheckMiddleware(req, res, next) {
    const token = req.header('X-Firebase-AppCheck');
    if (!token) {
      if (APP_CHECK_ENFORCED) {
        return res.status(401).json({
          error: 'App verification failed. Please refresh the page and try again.',
        });
      }
      return next();
    }

    try {
      await adminAppCheck.verifyToken(token);
      return next();
    } catch (err) {
      console.warn('App Check verification rejected request:', err?.message || err);
      return res.status(401).json({
        error: 'App verification failed. Please refresh the page and try again.',
      });
    }
  }

  /**
   * Verifies that the caller is signed in with a non-anonymous Firebase Auth
   * account (Google Sign-In). Required for Voice Decoding and Community Reports.
   */
  async function requireSignedInUserMiddleware(req, res, next) {
    const authHeader = req.header('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Please sign in with Google to use this feature.',
      });
    }
    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
      return res.status(401).json({
        error: 'Please sign in with Google to use this feature.',
      });
    }
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      const provider = decoded.firebase?.sign_in_provider;
      if (!decoded.uid || provider === 'anonymous') {
        return res.status(401).json({
          error: 'Please sign in with Google to use this feature.',
        });
      }
      req.signedInUid = decoded.uid;
      return next();
    } catch {
      return res.status(401).json({
        error: 'Your sign-in session expired. Please sign in with Google again.',
      });
    }
  }

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      files: MAX_MEDIA_FILES,
      fileSize: MAX_TOTAL_MEDIA_BYTES,
      fields: 20,
      fieldSize: 32 * 1024,
    },
  });

  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(self), geolocation=(), payment=()'
    );
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' https://www.google.com https://www.gstatic.com https://apis.google.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' blob: data: https://www.google.com",
        "media-src 'self' blob:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://www.google.com",
        "frame-src https://www.google.com https://recaptcha.google.com https://*.firebaseapp.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
      ].join('; ')
    );
    next();
  });

  app.use(express.json({
      limit: '64kb',
      // Keep the exact bytes for WhatsApp webhook signature verification.
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    }));

  // WhatsApp Cloud API intake (disabled with 404 unless all WHATSAPP_* env vars are set).
  const whatsappBot = createWhatsAppBot({
    config: whatsappConfig,
    fetchImpl,
    nowFn,
    prepareMediaFile,
    persistComplaint,
    onSaved: () => {
      clearReportCaches();
      triggerBackgroundPurge();
    },
  });
  app.get('/webhooks/whatsapp', whatsappBot.verifyHandler);
  app.post('/webhooks/whatsapp', whatsappBot.webhookHandler);

  app.get('/healthz', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      brand: 'OndaClara',
      appCheckEnforced: APP_CHECK_ENFORCED,
      retentionDays: REPORT_RETENTION_DAYS,
      whatsappEnabled: whatsappBot.enabled,
    });
  });

  // Decode a voice transcript into water categories and anonymized complaint details.
  // Locked behind Google Sign-In; any AI request strictly uses the user's own session token.
  // No audio is ever uploaded, logged, or stored.
  app.post(
    '/api/voice/decode',
    verifyAppCheckMiddleware,
    requireSignedInUserMiddleware,
    async (req, res) => {
      const clientIp = getClientIp(req);
      const limitRes = voiceDecodeLimiter.consume(clientIp);
      if (!limitRes.allowed) {
        res.setHeader('Retry-After', String(limitRes.retryAfterSec));
        return res.status(429).json({
          error:
            'Voice decoding rate limit reached. Please wait a moment and try again.',
        });
      }

      const rawUserKey = req.header('X-User-Gemini-Key') || '';
      const userGeminiKey = validateUserGeminiKey(rawUserKey);
      if (userGeminiKey === false) {
        voiceDecodeLimiter.release(clientIp, limitRes.token);
        return res.status(400).json({
          error: 'Invalid account token format.',
        });
      }

      const rawLang =
        typeof req.body?.language === 'string'
          ? req.body.language.trim().toLowerCase()
          : 'en';
      const language = ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'en';
      const transcript =
        typeof req.body?.transcript === 'string' ? req.body.transcript : '';

      try {
        const result = await decodeVoiceComplaint({
          transcript,
          language,
          userGeminiKey,
        });
        if (!result.ok) {
          if (result.discarded) {
            voiceDecodeLimiter.release(clientIp, limitRes.token);
            return res.status(result.status).json({
              discarded: true,
              code: result.code,
              allowedCategories: result.allowedCategories,
              error: result.error,
            });
          }
          return res.status(result.status).json({ error: result.error });
        }
        return res.status(200).json(result.data);
      } catch (err) {
        console.error('Voice decode error:', err);
        voiceDecodeLimiter.release(clientIp, limitRes.token);
        return res.status(500).json({
          error: 'Could not decode your voice report right now. Please try again.',
        });
      }
    }
  );

  // Generate a community water report for SABESP / government officials.
  // Locked behind Google Sign-In; strictly bounded to the 30-day active retention window.
  app.post(
    '/api/reports/summary',
    verifyAppCheckMiddleware,
    requireSignedInUserMiddleware,
    async (req, res) => {
      const parsedReq = validateReportRequest(req.body);
      if (!parsedReq.ok) {
        return res.status(parsedReq.status).json({ error: parsedReq.error });
      }

      const rawUserKey = req.header('X-User-Gemini-Key') || '';
      const userGeminiKey = validateUserGeminiKey(rawUserKey);
      if (userGeminiKey === false) {
        return res.status(400).json({
          error: 'Invalid account token format.',
        });
      }

      const clientIp = getClientIp(req);
      const limitRes = reportLimiter.consume(clientIp);
      if (!limitRes.allowed) {
        res.setHeader('Retry-After', String(limitRes.retryAfterSec));
        return res.status(429).json({
          error:
            'Report generation rate limit reached. Please wait before requesting another summary.',
        });
      }

      const { language, timeframe } = parsedReq.data;
      const nowDate = nowFn();
      const nowMs = nowDate.getTime();
      const windowDays = timeframe === '7d' ? 7 : REPORT_RETENTION_DAYS;
      const sinceDate = new Date(nowMs - windowDays * 24 * 60 * 60 * 1000);

      triggerBackgroundPurge();

      try {
        const snap = await adminDb
          .collection(COMPLAINTS_COLLECTION)
          .where('createdAt', '>=', Timestamp.fromDate(sinceDate))
          .orderBy('createdAt', 'desc')
          .limit(200)
          .get();

        const complaints = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            categories: Array.isArray(data.categories)
              ? data.categories
              : typeof data.category === 'string'
                ? [data.category]
                : [],
            details:
              typeof data.details === 'string'
                ? data.details
                : typeof data.body === 'string'
                  ? data.body
                  : '',
            media: Array.isArray(data.media) ? data.media : [],
            upvoteCount:
              typeof data.upvoteCount === 'number' && data.upvoteCount > 0
                ? Math.floor(data.upvoteCount)
                : 0,
            createdAt: parseFirestoreDate(data.createdAt),
            expiresAt: parseFirestoreDate(data.expiresAt),
          };
        });

        const latestId = complaints[0]?.id || 'empty';
        const cacheKey = `${language}:${timeframe}:${complaints.length}:${latestId}`;

        // Only serve shared cache when no personal session token is supplied
        if (!userGeminiKey) {
          const cached = reportCache.get(cacheKey);
          if (cached && cached.expiresAt > nowMs) {
            return res.status(200).json(cached.payload);
          }
        }

        const result = await generateCommunityReport({
          complaints,
          language,
          timeframe,
          userGeminiKey,
          nowMs,
        });

        if (!result.ok) {
          return res.status(result.status).json({ error: result.error });
        }

        if (!userGeminiKey) {
          reportCache.set(cacheKey, {
            expiresAt: nowMs + REPORT_CACHE_TTL_MS,
            payload: result.data,
          });
          if (reportCache.size > 30) {
            const oldestKey = reportCache.keys().next().value;
            if (oldestKey) reportCache.delete(oldestKey);
          }
        }

        return res.status(200).json(result.data);
      } catch (err) {
        console.error('Failed to generate community water report:', err);
        reportLimiter.release(clientIp, limitRes.token);
        return res.status(500).json({
          error:
            'Could not generate the community report right now. Please try again.',
        });
      }
    }
  );

  // Toggle (or explicitly set) the signed-in user's upvote on a report.
  // One vote per user per report is enforced by using the voter's uid as the
  // document ID of complaints/{id}/upvotes/{uid} inside a Firestore transaction.
  // Body: optional { upvoted: boolean } for idempotent set; omit to toggle.
  app.post(
    '/api/complaints/:id/upvote',
    verifyAppCheckMiddleware,
    requireSignedInUserMiddleware,
    async (req, res) => {
      const complaintId = String(req.params.id || '');
      if (!COMPLAINT_ID_PATTERN.test(complaintId)) {
        return res.status(400).json({ error: 'Invalid report ID.' });
      }

      const desired = req.body?.upvoted;
      if (desired !== undefined && typeof desired !== 'boolean') {
        return res
          .status(400)
          .json({ error: '"upvoted" must be true or false when provided.' });
      }

      const uid = req.signedInUid;
      const limitRes = upvoteLimiter.consume(uid);
      if (!limitRes.allowed) {
        res.setHeader('Retry-After', String(limitRes.retryAfterSec));
        return res.status(429).json({
          error: 'You are upvoting too quickly. Please wait a moment and try again.',
        });
      }

      const nowDate = nowFn();
      const complaintRef = adminDb
        .collection(COMPLAINTS_COLLECTION)
        .doc(complaintId);
      const voteRef = complaintRef.collection(UPVOTES_SUBCOLLECTION).doc(uid);

      try {
        const outcome = await adminDb.runTransaction(async (tx) => {
          const complaintSnap = await tx.get(complaintRef);
          if (!complaintSnap.exists) return { notFound: true };

          const data = complaintSnap.data() || {};
          const createdAt = parseFirestoreDate(data.createdAt);
          if (
            !createdAt ||
            createdAt.getTime() < nowDate.getTime() - REPORT_RETENTION_MS
          ) {
            return { notFound: true };
          }

          const voteSnap = await tx.get(voteRef);
          const hadVote = voteSnap.exists;
          const wantVote = typeof desired === 'boolean' ? desired : !hadVote;
          let count =
            typeof data.upvoteCount === 'number' && data.upvoteCount > 0
              ? Math.floor(data.upvoteCount)
              : 0;

          if (wantVote && !hadVote) {
            count += 1;
            tx.set(voteRef, {
              createdAt: Timestamp.fromDate(nowDate),
              expiresAt:
                data.expiresAt ??
                Timestamp.fromDate(
                  new Date(createdAt.getTime() + REPORT_RETENTION_MS)
                ),
            });
            tx.update(complaintRef, { upvoteCount: count });
          } else if (!wantVote && hadVote) {
            count = Math.max(0, count - 1);
            tx.delete(voteRef);
            tx.update(complaintRef, { upvoteCount: count });
          }

          return { upvoted: wantVote, upvoteCount: count };
        });

        if (outcome.notFound) {
          upvoteLimiter.release(uid, limitRes.token);
          return res.status(404).json({
            error: 'This report is no longer available.',
          });
        }

        clearReportCaches();
        return res.status(200).json({
          id: complaintId,
          upvoted: outcome.upvoted,
          upvoteCount: outcome.upvoteCount,
        });
      } catch (err) {
        console.error('Failed to toggle upvote:', err);
        upvoteLimiter.release(uid, limitRes.token);
        return res.status(500).json({
          error: 'Could not update your upvote right now. Please try again.',
        });
      }
    }
  );

  // Which of these reports has the signed-in user already upvoted?
  // Body: { ids: string[] } (max 100). Returns { upvotedIds: string[] }.
  app.post(
    '/api/upvotes/lookup',
    verifyAppCheckMiddleware,
    requireSignedInUserMiddleware,
    async (req, res) => {
      const rawIds = req.body?.ids;
      if (!Array.isArray(rawIds) || rawIds.length > MAX_UPVOTE_LOOKUP_IDS) {
        return res.status(400).json({
          error: `Provide up to ${MAX_UPVOTE_LOOKUP_IDS} report IDs.`,
        });
      }
      const ids = Array.from(
        new Set(
          rawIds.filter(
            (id) => typeof id === 'string' && COMPLAINT_ID_PATTERN.test(id)
          )
        )
      );

      try {
        const results = await Promise.all(
          ids.map(async (id) => {
            const snap = await adminDb
              .collection(COMPLAINTS_COLLECTION)
              .doc(id)
              .collection(UPVOTES_SUBCOLLECTION)
              .doc(req.signedInUid)
              .get();
            return snap.exists ? id : null;
          })
        );
        return res.status(200).json({
          upvotedIds: results.filter((id) => id !== null),
        });
      } catch (err) {
        console.error('Failed to look up upvotes:', err);
        return res.status(500).json({
          error: 'Could not load your upvotes right now.',
        });
      }
    }
  );

  // Create a new public water complaint (rate-limited, honeypot-checked, validated, 30-day automatic lifecycle)
  app.post('/api/complaints', verifyAppCheckMiddleware, (req, res) => {
    upload.array('media', MAX_MEDIA_FILES)(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError) {
          if (uploadErr.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
              error: 'Uploaded media exceeds the 10 MB total limit per post.',
            });
          }
          if (uploadErr.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
              error: `You can attach up to ${MAX_MEDIA_FILES} photos or videos per complaint.`,
            });
          }
        }
        return res.status(400).json({
          error: uploadErr.message || 'Invalid upload payload.',
        });
      }

      const nowDate = nowFn();
      const expiresAtDate = new Date(nowDate.getTime() + REPORT_RETENTION_MS);

      // 1. Invisible honeypot trap: silently accept and discard bot submissions
      const honeypot =
        typeof req.body?.website === 'string' ? req.body.website.trim() : '';
      if (honeypot.length > 0) {
        return res.status(201).json({
          id: `oc_${crypto.randomBytes(6).toString('hex')}`,
          expiresAt: expiresAtDate.toISOString(),
          retentionDays: REPORT_RETENTION_DAYS,
        });
      }

      // 2. Pre-check IP rate limit: max 5 complaints per IP per hour
      const clientIp = getClientIp(req);
      const limitStatus = createPostLimiter.check(clientIp);
      if (!limitStatus.allowed) {
        res.setHeader('Retry-After', String(limitStatus.retryAfterSec));
        return res.status(429).json({
          error:
            'Rate limit reached: you can submit up to 5 complaints per hour from this network. Please try again later.',
        });
      }

      // 3. Strictly parse & validate text fields against the 4 allowed categories, scope rules, & exploit patterns
      const validated = parseAndValidateComplaintPayload(req.body);
      if (!validated.ok) {
        if (validated.discarded) {
          return res.status(validated.status).json({
            discarded: true,
            code: validated.code,
            allowedCategories: validated.allowedCategories,
            error: validated.error,
          });
        }
        return res.status(validated.status).json({ error: validated.error });
      }
      const { categories, details, isAnonymous, authorName } = validated.data;

      // 4. Validate uploaded media files (MIME, magic bytes, 10MB total cap)
      const uploadedFiles = Array.isArray(req.files) ? req.files : [];
      if (uploadedFiles.length > MAX_MEDIA_FILES) {
        return res.status(400).json({
          error: `You can attach up to ${MAX_MEDIA_FILES} photos or videos per complaint.`,
        });
      }

      let totalMediaBytes = 0;
      const preparedMedia = [];

      for (const file of uploadedFiles) {
        const prepared = prepareMediaFile(file, totalMediaBytes);
        if (!prepared.ok) {
          return res.status(prepared.status).json({ error: prepared.error });
        }
        totalMediaBytes = prepared.totalBytes;
        preparedMedia.push(prepared.item);
      }

      // 5. Atomically reserve rate-limit slot before async Firestore writes
      const rateReservation = createPostLimiter.consume(clientIp);
      if (!rateReservation.allowed) {
        res.setHeader('Retry-After', String(rateReservation.retryAfterSec));
        return res.status(429).json({
          error:
            'Rate limit reached: you can submit up to 5 complaints per hour from this network. Please try again later.',
        });
      }

      // 6. Persist public complaint (no ownerId) + mediaChunks with 30-day TTL timestamp
      try {
        const saved = await persistComplaint({
          nowDate,
          categories,
          details,
          isAnonymous,
          authorName,
          preparedMedia,
        });
        clearReportCaches();
        triggerBackgroundPurge();

        return res.status(201).json({
          id: saved.id,
          expiresAt: saved.expiresAtDate.toISOString(),
          retentionDays: REPORT_RETENTION_DAYS,
        });
      } catch (err) {
        console.error('Failed to persist complaint:', err);
        createPostLimiter.release(clientIp, rateReservation.token);
        return res.status(500).json({
          error: 'Could not save your complaint right now. Please try again.',
        });
      }
    });
  });

  app.use(
    express.static(distDir, {
      index: false,
      maxAge: '1h',
    })
  );

  // Dynamic server-side Open Graph / Twitter Card preview tags for shareable report URLs
  // so WhatsApp, Instagram DMs, Facebook, and X unfurl live report metadata without JS.
  app.get('/report', async (req, res) => {
    const { days, timeframe, language } = parseShareReportParams(req.query);
    const baseUrl = resolvePublicBaseUrl(req.get('host'));
    const nowDate = nowFn();
    const nowMs = nowDate.getTime();
    const cacheKey = `${language}:${days}:${baseUrl}`;

    let ogData = null;
    const cached = ogCache.get(cacheKey);
    if (cached && cached.expiresAt > nowMs) {
      ogData = cached.ogData;
    } else {
      triggerBackgroundPurge();
      let summary = null;
      try {
        if (adminDb) {
          const sinceDate = new Date(nowMs - days * 24 * 60 * 60 * 1000);
          const snap = await adminDb
            .collection(COMPLAINTS_COLLECTION)
            .where('createdAt', '>=', Timestamp.fromDate(sinceDate))
            .orderBy('createdAt', 'desc')
            .limit(200)
            .get();

          const complaints = snap.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              categories: Array.isArray(data.categories)
                ? data.categories
                : typeof data.category === 'string'
                  ? [data.category]
                  : [],
              details:
                typeof data.details === 'string'
                  ? data.details
                  : typeof data.body === 'string'
                    ? data.body
                    : '',
              media: Array.isArray(data.media) ? data.media : [],
              upvoteCount:
                typeof data.upvoteCount === 'number' && data.upvoteCount > 0
                  ? Math.floor(data.upvoteCount)
                  : 0,
              createdAt: parseFirestoreDate(data.createdAt),
              expiresAt: parseFirestoreDate(data.expiresAt),
            };
          });

          const result = await generateCommunityReport({
            complaints,
            language,
            timeframe,
            userGeminiKey: null,
            nowMs,
          });
          if (result.ok) {
            summary = result.data;
          }
        }
      } catch (err) {
        console.warn('OG report summary fallback:', err?.message || err);
      }

      ogData = buildReportOpenGraphData({
        summary,
        language,
        days,
        baseUrl,
      });

      ogCache.set(cacheKey, {
        expiresAt: nowMs + REPORT_CACHE_TTL_MS,
        ogData,
      });
      if (ogCache.size > 40) {
        const oldestKey = ogCache.keys().next().value;
        if (oldestKey) ogCache.delete(oldestKey);
      }
    }

    const html = injectOpenGraphMeta(loadIndexHtml(), ogData);
    return res
      .status(200)
      .set('Content-Type', 'text/html; charset=utf-8')
      .set('Cache-Control', 'public, max-age=60')
      .send(html);
  });

  app.get(
    ['/', '/complaints', '/complaints/*', '/about'],
    (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    }
  );

  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });

  app.locals.whatsappBot = whatsappBot;
  return app;
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const firebaseConfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
  );

  const adminApp = initializeApp({
    projectId: firebaseConfig.projectId,
  });
  const adminAuth = getAuth(adminApp);
  const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
  const adminAppCheck = getAppCheck(adminApp);

  const app = createApp({ adminDb, adminAuth, adminAppCheck });
  const port = Number(process.env.PORT) || 8080;
  const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

  app.listen(port, host, () => {
    console.log(`OndaClara server listening on http://localhost:${port}`);
    purgeExpiredComplaints(adminDb).catch((err) => {
      console.warn('Initial 30-day retention sweep warning:', err?.message || err);
    });
  });
}
