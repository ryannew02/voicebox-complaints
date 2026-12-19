import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initializeApp } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp = initializeApp({
  projectId: firebaseConfig.projectId,
});
const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const adminAppCheck = getAppCheck(adminApp);

const COMPLAINTS_COLLECTION = 'complaints';
const MEDIA_CHUNKS_SUBCOLLECTION = 'mediaChunks';
const OWNERS_COLLECTION = 'complaintOwners';

const ALLOWED_CATEGORIES = new Set([
  'Water Outage',
  'Leaks & Pipe Damage',
  'Water Quality',
  'Sewage & Sanitation',
  'Billing & Metering',
  'Customer Service',
  'Street & Sidewalk Repair',
  'Other',
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const MAX_DETAILS_LENGTH = 2000;
const MAX_AUTHOR_LENGTH = 60;
const MAX_MEDIA_FILES = 4;
const MAX_TOTAL_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB total per post
const MAX_FILENAME_LENGTH = 120;
const CHUNK_CHAR_SIZE = 500_000;

const CREATE_RATE_LIMIT_MAX = 5;
const CREATE_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const DELETE_CODE_FAIL_MAX = 15;
const DELETE_CODE_FAIL_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const APP_CHECK_ENFORCED = process.env.APP_CHECK_ENFORCED === 'true';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateDeleteCode() {
  const bytes = crypto.randomBytes(12);
  let chars = '';
  for (let i = 0; i < 12; i += 1) {
    chars += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `VB-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

function normalizeDeleteCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function hashDeleteCode(code) {
  return crypto
    .createHash('sha256')
    .update(normalizeDeleteCode(code))
    .digest('hex');
}

function safeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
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
    record(key) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (store.get(key) || []).filter((t) => t > cutoff);
      recent.push(now);
      store.set(key, recent);
    },
  };
}

const createPostLimiter = createSlidingWindowLimiter(
  CREATE_RATE_LIMIT_MAX,
  CREATE_RATE_LIMIT_WINDOW_MS
);
const deleteCodeFailLimiter = createSlidingWindowLimiter(
  DELETE_CODE_FAIL_MAX,
  DELETE_CODE_FAIL_WINDOW_MS
);

function getClientIp(req) {
  // Rely on Express trust proxy = 1 (Cloud Run appends the real client IP on the right),
  // rather than manually reading the spoofable leftmost X-Forwarded-For entry.
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function sanitizeFileName(name) {
  const cleaned = String(name || '')
    .trim()
    .replace(/[^\w.\- ()]/g, '_');
  return (cleaned || 'attachment').slice(0, MAX_FILENAME_LENGTH);
}

function matchesMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  switch (mimeType) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case 'image/gif':
      return (
        buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
        buffer.subarray(0, 6).toString('ascii') === 'GIF89a'
      );
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'video/mp4':
    case 'video/quicktime':
      return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'video/webm':
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    default:
      return false;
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

async function verifyOptionalBearerUid(req) {
  const authHeader = req.header('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    return decoded.uid || null;
  } catch {
    return null;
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
const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const distDir = path.join(__dirname, 'dist');

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '64kb' }));

app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok', appCheckEnforced: APP_CHECK_ENFORCED });
});

// Return complaint IDs created by the caller's current silent anonymous session
app.get('/api/my-complaints', verifyAppCheckMiddleware, async (req, res) => {
  const uid = await verifyOptionalBearerUid(req);
  if (!uid) {
    return res.status(401).json({ error: 'Valid session token required.' });
  }

  try {
    const ownersSnap = await adminDb
      .collection(OWNERS_COLLECTION)
      .where('ownerId', '==', uid)
      .limit(200)
      .get();

    return res.status(200).json({
      complaintIds: ownersSnap.docs.map((d) => d.id),
    });
  } catch (err) {
    console.error('Error fetching owned complaints:', err);
    return res.status(500).json({ error: 'Could not look up your posts.' });
  }
});

// Create a new public complaint (rate-limited, honeypot-checked, validated, privacy-hardened)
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

    // 1. Invisible honeypot trap: silently accept and discard bot submissions
    const honeypot =
      typeof req.body?.website === 'string' ? req.body.website.trim() : '';
    if (honeypot.length > 0) {
      return res.status(201).json({
        id: `vb_${crypto.randomBytes(6).toString('hex')}`,
        deleteCode: generateDeleteCode(),
      });
    }

    // 2. IP-based rate limit: max 5 complaints per IP per hour
    const clientIp = getClientIp(req);
    const limitStatus = createPostLimiter.check(clientIp);
    if (!limitStatus.allowed) {
      res.setHeader('Retry-After', String(limitStatus.retryAfterSec));
      return res.status(429).json({
        error:
          'Rate limit reached: you can submit up to 5 complaints per hour from this network. Please try again later.',
      });
    }

    // 3. Verify silent Firebase Anonymous Auth ID token
    const uid = await verifyOptionalBearerUid(req);
    if (!uid) {
      return res.status(401).json({
        error:
          'Could not verify your anonymous session. Please refresh the page and try again.',
      });
    }

    // 4. Validate categories
    let rawCategories;
    try {
      rawCategories =
        typeof req.body?.categories === 'string'
          ? JSON.parse(req.body.categories)
          : req.body?.categories;
    } catch {
      return res.status(400).json({ error: 'Invalid categories format.' });
    }

    if (!Array.isArray(rawCategories)) {
      return res
        .status(400)
        .json({ error: 'Please select at least one category.' });
    }

    const categories = Array.from(
      new Set(
        rawCategories.filter(
          (c) => typeof c === 'string' && ALLOWED_CATEGORIES.has(c)
        )
      )
    );
    if (categories.length < 1 || categories.length > ALLOWED_CATEGORIES.size) {
      return res
        .status(400)
        .json({ error: 'Please select at least one valid category.' });
    }

    // 5. Validate details & author attribution
    const details =
      typeof req.body?.details === 'string' ? req.body.details.trim() : '';
    if (details.length > MAX_DETAILS_LENGTH) {
      return res.status(400).json({
        error: `Additional details must be ${MAX_DETAILS_LENGTH} characters or fewer.`,
      });
    }

    const isAnonymous = String(req.body?.isAnonymous) !== 'false';
    const rawAuthor = isAnonymous
      ? 'Anonymous'
      : String(req.body?.authorName || '').trim() || 'Community Member';
    const authorName = rawAuthor.replace(/[\r\n\t]/g, ' ').slice(0, MAX_AUTHOR_LENGTH);
    if (!authorName) {
      return res.status(400).json({ error: 'Invalid display name.' });
    }
    if (!isAnonymous && /[^\s@]+@[^\s@]+\.[^\s@]+/.test(authorName)) {
      return res.status(400).json({
        error: 'Please do not enter an email address as your public display name.',
      });
    }

    // 6. Validate uploaded media files (MIME, magic bytes, 10MB total cap)
    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    if (uploadedFiles.length > MAX_MEDIA_FILES) {
      return res.status(400).json({
        error: `You can attach up to ${MAX_MEDIA_FILES} photos or videos per complaint.`,
      });
    }

    let totalMediaBytes = 0;
    const preparedMedia = [];

    for (const file of uploadedFiles) {
      const mimeType = file.mimetype;
      const isImage = ALLOWED_IMAGE_MIMES.has(mimeType);
      const isVideo = ALLOWED_VIDEO_MIMES.has(mimeType);

      if (!isImage && !isVideo) {
        return res.status(400).json({
          error: `Unsupported file type "${mimeType}". Only JPG, PNG, WebP, GIF images and MP4, WebM, MOV videos are allowed.`,
        });
      }

      if (!file.buffer || file.buffer.length === 0) {
        return res.status(400).json({ error: 'Empty media file uploaded.' });
      }

      totalMediaBytes += file.buffer.length;
      if (totalMediaBytes > MAX_TOTAL_MEDIA_BYTES) {
        return res.status(413).json({
          error: 'Total media attachments exceed the 10 MB limit per post.',
        });
      }

      if (!matchesMagicBytes(file.buffer, mimeType)) {
        return res.status(400).json({
          error: `File "${sanitizeFileName(file.originalname)}" does not match its declared ${mimeType} format.`,
        });
      }

      const mediaId = crypto.randomBytes(10).toString('hex');
      const base64 = file.buffer.toString('base64');
      const chunks = [];
      for (let i = 0; i < base64.length; i += CHUNK_CHAR_SIZE) {
        chunks.push(base64.slice(i, i + CHUNK_CHAR_SIZE));
      }

      preparedMedia.push({
        meta: {
          id: mediaId,
          kind: isImage ? 'image' : 'video',
          mimeType,
          fileName: sanitizeFileName(file.originalname),
          sizeBytes: file.buffer.length,
          chunkCount: chunks.length,
        },
        chunks,
      });
    }

    // 7. Atomically reserve rate-limit slot before async Firestore writes (prevents concurrent burst bypass)
    const rateReservation = createPostLimiter.consume(clientIp);
    if (!rateReservation.allowed) {
      res.setHeader('Retry-After', String(rateReservation.retryAfterSec));
      return res.status(429).json({
        error:
          'Rate limit reached: you can submit up to 5 complaints per hour from this network. Please try again later.',
      });
    }

    // 8. Persist public complaint (no ownerId!), mediaChunks, and private owner record
    const deleteCode = generateDeleteCode();
    const deleteCodeHash = hashDeleteCode(deleteCode);
    const complaintRef = adminDb.collection(COMPLAINTS_COLLECTION).doc();
    const complaintId = complaintRef.id;
    const ownerRef = adminDb.collection(OWNERS_COLLECTION).doc(complaintId);

    const writtenChunkRefs = [];
    try {
      const timestamp = FieldValue.serverTimestamp();

      // Write public complaint + private owner record atomically
      const initBatch = adminDb.batch();
      initBatch.set(complaintRef, {
        categories,
        details,
        media: preparedMedia.map((m) => m.meta),
        authorName,
        isAnonymous,
        createdAt: timestamp,
      });
      initBatch.set(ownerRef, {
        ownerId: uid,
        deleteCodeHash,
        createdAt: timestamp,
      });
      await initBatch.commit();

      // Write media chunks in small batches (stays well under Firestore 10 MiB batch limit)
      const allChunks = [];
      for (const item of preparedMedia) {
        item.chunks.forEach((chunkData, chunkIndex) => {
          allChunks.push({
            mediaId: item.meta.id,
            chunkIndex,
            data: chunkData,
          });
        });
      }

      const CHUNKS_PER_BATCH = 5;
      for (let i = 0; i < allChunks.length; i += CHUNKS_PER_BATCH) {
        const slice = allChunks.slice(i, i + CHUNKS_PER_BATCH);
        const batch = adminDb.batch();
        for (const chunk of slice) {
          const chunkRef = complaintRef
            .collection(MEDIA_CHUNKS_SUBCOLLECTION)
            .doc(`${chunk.mediaId}_${chunk.chunkIndex}`);
          batch.set(chunkRef, {
            complaintId,
            mediaId: chunk.mediaId,
            chunkIndex: chunk.chunkIndex,
            data: chunk.data,
            createdAt: FieldValue.serverTimestamp(),
          });
          writtenChunkRefs.push(chunkRef);
        }
        await batch.commit();
      }

      return res.status(201).json({
        id: complaintId,
        deleteCode,
      });
    } catch (err) {
      console.error('Failed to persist complaint:', err);
      createPostLimiter.release(clientIp, rateReservation.token);
      // Roll back partial documents on failure
      try {
        for (const ref of writtenChunkRefs) {
          await ref.delete().catch(() => undefined);
        }
        await complaintRef.delete().catch(() => undefined);
        await ownerRef.delete().catch(() => undefined);
      } catch {
        // Ignore rollback errors
      }
      return res.status(500).json({
        error: 'Could not save your complaint right now. Please try again.',
      });
    }
  });
});

// Delete a complaint via same-browser anonymous UID OR one-time deletion code
app.delete('/api/complaints/:id', verifyAppCheckMiddleware, async (req, res) => {
  const complaintId = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(complaintId)) {
    return res.status(400).json({ error: 'Invalid complaint ID.' });
  }

  const clientIp = getClientIp(req);
  const providedCode =
    typeof req.body?.deleteCode === 'string'
      ? req.body.deleteCode.trim()
      : String(req.header('X-Delete-Code') || '').trim();

  if (providedCode) {
    const codeLimit = deleteCodeFailLimiter.check(clientIp);
    if (!codeLimit.allowed) {
      res.setHeader('Retry-After', String(codeLimit.retryAfterSec));
      return res.status(429).json({
        error: 'Too many failed deletion code attempts. Please try again later.',
      });
    }
  }

  try {
    const complaintRef = adminDb.collection(COMPLAINTS_COLLECTION).doc(complaintId);
    const ownerRef = adminDb.collection(OWNERS_COLLECTION).doc(complaintId);

    const [complaintSnap, ownerSnap] = await Promise.all([
      complaintRef.get(),
      ownerRef.get(),
    ]);

    if (!complaintSnap.exists) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const ownerData = ownerSnap.exists ? ownerSnap.data() : null;
    const expectedOwnerId =
      typeof ownerData?.ownerId === 'string' ? ownerData.ownerId : null;
    const expectedCodeHash =
      typeof ownerData?.deleteCodeHash === 'string'
        ? ownerData.deleteCodeHash
        : null;

    let authorized = false;

    // Option A: Same-browser silent Anonymous Auth UID match
    const callerUid = await verifyOptionalBearerUid(req);
    if (callerUid && expectedOwnerId && callerUid === expectedOwnerId) {
      authorized = true;
    }

    // Option B: Cross-device one-time secret deletion code match (SHA-256)
    if (!authorized && providedCode) {
      if (expectedCodeHash) {
        const candidateHash = hashDeleteCode(providedCode);
        if (safeHexEqual(candidateHash, expectedCodeHash)) {
          authorized = true;
        }
      }
      if (!authorized) {
        deleteCodeFailLimiter.record(clientIp);
        return res.status(403).json({
          error: 'Incorrect deletion code for this complaint.',
        });
      }
    }

    if (!authorized) {
      return res.status(403).json({
        error:
          'You are not authorized to delete this complaint. If you are on a different device, use your deletion code.',
      });
    }

    // Delete media chunks in batches, then complaint + owner record
    const chunksSnap = await complaintRef
      .collection(MEDIA_CHUNKS_SUBCOLLECTION)
      .get();

    const refsToDelete = [
      ...chunksSnap.docs.map((d) => d.ref),
      complaintRef,
      ...(ownerSnap.exists ? [ownerRef] : []),
    ];

    const BATCH_LIMIT = 400;
    for (let i = 0; i < refsToDelete.length; i += BATCH_LIMIT) {
      const batch = adminDb.batch();
      for (const ref of refsToDelete.slice(i, i + BATCH_LIMIT)) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    return res.status(200).json({ deleted: true, id: complaintId });
  } catch (err) {
    console.error('Error deleting complaint:', err);
    return res.status(500).json({
      error: 'Could not delete this complaint right now. Please try again.',
    });
  }
});

app.use(
  express.static(distDir, {
    index: false,
    maxAge: '1h',
  })
);

app.get(['/', '/complaints', '/complaints/*', '/about'], (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, host, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
