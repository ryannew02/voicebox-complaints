import crypto from 'node:crypto';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_CATEGORY_LIST,
  formatOutOfScopeMessage,
  validateSubmissionScope,
} from './categoryClassifier.js';

export { ALLOWED_CATEGORIES, ALLOWED_CATEGORY_LIST };

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

export const ALLOWED_LANGUAGES = new Set(['en', 'pt', 'es']);
export const ALLOWED_TIMEFRAMES = new Set(['all', '7d', '30d']);

export const MAX_DETAILS_LENGTH = 2000;
export const MAX_AUTHOR_LENGTH = 60;
export const MAX_MEDIA_FILES = 4;
export const MAX_TOTAL_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB total per post
export const MAX_FILENAME_LENGTH = 120;

const CONTROL_CHARS_INLINE = /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const CONTROL_CHARS_MULTILINE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

// Targeted exploit patterns (XSS, SQL injection, NoSQL/prototype injection)
// Designed to catch attack payloads without blocking normal resident water complaints.
const EXPLOIT_PATTERNS = [
  {
    name: 'xss_tag',
    pattern: /<\s*(script|iframe|object|embed|svg|math|form|meta|link|base)\b/i,
  },
  {
    name: 'xss_uri',
    pattern: /\b(javascript|vbscript)\s*:|data\s*:\s*text\/html/i,
  },
  {
    name: 'xss_event_handler',
    pattern: /\bon(error|load|click|mouseover|focus|blur|submit|input)\s*=/i,
  },
  {
    name: 'sqli_union',
    pattern: /\bunion\s+(all\s+)?select\b/i,
  },
  {
    name: 'sqli_stacked_query',
    pattern: /;\s*(drop|delete|truncate|alter|exec|execute|insert|update)\s+(table|database|into|from|set)\b/i,
  },
  {
    name: 'sqli_tautology',
    pattern: /['"]\s*(or|and)\s+['"]?\s*\d+\s*['"]?\s*=\s*['"]?\s*\d+/i,
  },
  {
    name: 'sqli_time_probe',
    pattern: /\b(sleep|pg_sleep|benchmark)\s*\(\s*\d+|\bwaitfor\s+delay\b/i,
  },
  {
    name: 'nosql_or_proto_probe',
    pattern: /__proto__|constructor\s*\.\s*prototype|\$(where|ne|gt|gte|lt|lte|regex|expr)\b/i,
  },
];

export function sanitizePlainText(
  raw,
  { maxLength = MAX_DETAILS_LENGTH, preserveNewlines = false } = {}
) {
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = raw.normalize('NFC');
  const cleaned = normalized
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(
      preserveNewlines ? CONTROL_CHARS_MULTILINE : CONTROL_CHARS_INLINE,
      preserveNewlines ? '' : ' '
    )
    .trim();

  if (cleaned.length > maxLength) {
    return null;
  }
  return cleaned;
}

export function detectSecurityExploit(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return null;
  }
  for (const rule of EXPLOIT_PATTERNS) {
    if (rule.pattern.test(text)) {
      return rule.name;
    }
  }
  return null;
}

export function validateComplaintId(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function validateDeleteCodeInput(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = sanitizePlainText(raw, {
    maxLength: 64,
    preserveNewlines: false,
  });
  if (!cleaned) return null;
  const normalized = cleaned.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (normalized.length < 8 || normalized.length > 32) {
    return null;
  }
  return normalized;
}

// Temporary universal dev override delete code requested for testing/moderation.
// Remove or override via DEV_OVERRIDE_DELETE_CODE before broad public launch.
const DEFAULT_DEV_OVERRIDE_DELETE_CODE = 'OC-1234-5678-ABCD';

/**
 * Resolves the developer override delete code hash from runtime environment
 * variables, falling back to DEFAULT_DEV_OVERRIDE_DELETE_CODE.
 */
export function resolveDevOverrideCodeHash(env = process.env) {
  const rawHash =
    typeof env?.DEV_OVERRIDE_DELETE_CODE_HASH === 'string'
      ? env.DEV_OVERRIDE_DELETE_CODE_HASH.trim().toLowerCase()
      : '';
  if (/^[a-f0-9]{64}$/.test(rawHash)) {
    return rawHash;
  }

  const rawCode =
    typeof env?.DEV_OVERRIDE_DELETE_CODE === 'string' &&
    env.DEV_OVERRIDE_DELETE_CODE.trim()
      ? env.DEV_OVERRIDE_DELETE_CODE.trim()
      : DEFAULT_DEV_OVERRIDE_DELETE_CODE;

  const normalized = validateDeleteCodeInput(rawCode);
  if (!normalized || normalized.length < 12) {
    console.warn(
      'Ignoring DEV_OVERRIDE_DELETE_CODE: must contain at least 12 alphanumeric characters.'
    );
    return null;
  }

  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function sanitizeFileName(name) {
  const base = String(name || '')
    .replace(/[/\\]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(CONTROL_CHARS_INLINE, '')
    .trim()
    .replace(/[^\w.\- ()]/g, '_');
  return (base || 'attachment').slice(0, MAX_FILENAME_LENGTH);
}

export function matchesMagicBytes(buffer, mimeType) {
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

export function parseAndValidateComplaintPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Invalid request payload.' };
  }

  const rawLang =
    typeof body.language === 'string'
      ? body.language.trim().toLowerCase()
      : 'en';
  const language = ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'en';

  // 1. Parse and strictly allowlist the 4 supported water categories
  let parsedCategories;
  if (typeof body.categories === 'string') {
    if (body.categories.length > 1024) {
      return { ok: false, status: 400, error: 'Invalid categories payload.' };
    }
    try {
      parsedCategories = JSON.parse(body.categories);
    } catch {
      return { ok: false, status: 400, error: 'Invalid categories format.' };
    }
  } else if (Array.isArray(body.categories)) {
    parsedCategories = body.categories;
  } else {
    return {
      ok: false,
      status: 422,
      discarded: true,
      code: 'OUT_OF_SCOPE_REPORT',
      allowedCategories: ALLOWED_CATEGORY_LIST,
      error: formatOutOfScopeMessage(language),
    };
  }

  if (
    !Array.isArray(parsedCategories) ||
    parsedCategories.length < 1 ||
    parsedCategories.length > ALLOWED_CATEGORIES.size
  ) {
    return {
      ok: false,
      status: 422,
      discarded: true,
      code: 'OUT_OF_SCOPE_REPORT',
      allowedCategories: ALLOWED_CATEGORY_LIST,
      error: formatOutOfScopeMessage(language),
    };
  }

  const validCategories = [];
  const seen = new Set();
  for (const item of parsedCategories) {
    if (typeof item !== 'string' || !ALLOWED_CATEGORIES.has(item)) {
      return {
        ok: false,
        status: 422,
        discarded: true,
        code: 'OUT_OF_SCOPE_REPORT',
        allowedCategories: ALLOWED_CATEGORY_LIST,
        error: formatOutOfScopeMessage(language),
      };
    }
    if (!seen.has(item)) {
      seen.add(item);
      validCategories.push(item);
    }
  }

  // 2. Validate and sanitize optional details
  const rawDetails = body.details === undefined ? '' : body.details;
  const details = sanitizePlainText(rawDetails, {
    maxLength: MAX_DETAILS_LENGTH,
    preserveNewlines: true,
  });
  if (details === null) {
    return {
      ok: false,
      status: 400,
      error: `Additional details must be plain text of ${MAX_DETAILS_LENGTH} characters or fewer.`,
    };
  }

  const detailsExploit = detectSecurityExploit(details);
  if (detailsExploit) {
    return {
      ok: false,
      status: 400,
      error:
        'Your submission contains disallowed script or code syntax. Please describe the water issue in plain text.',
    };
  }

  // 3. Enforce content scope against the 4 supported categories (discard off-topic reports)
  const scopeResult = validateSubmissionScope({
    categories: validCategories,
    details,
    language,
  });
  if (!scopeResult.ok) {
    return scopeResult;
  }

  // 4. Validate attribution strictly
  if (
    body.isAnonymous !== undefined &&
    typeof body.isAnonymous !== 'string' &&
    typeof body.isAnonymous !== 'boolean'
  ) {
    return { ok: false, status: 400, error: 'Invalid anonymity flag.' };
  }
  const isAnonymous = String(body.isAnonymous) !== 'false';

  let authorName = 'Anonymous';
  if (!isAnonymous) {
    const rawAuthor = body.authorName === undefined ? '' : body.authorName;
    const sanitizedAuthor = sanitizePlainText(rawAuthor, {
      maxLength: MAX_AUTHOR_LENGTH,
      preserveNewlines: false,
    });
    if (sanitizedAuthor === null) {
      return {
        ok: false,
        status: 400,
        error: `Public display name must be plain text of ${MAX_AUTHOR_LENGTH} characters or fewer.`,
      };
    }
    const authorExploit = detectSecurityExploit(sanitizedAuthor);
    if (authorExploit) {
      return {
        ok: false,
        status: 400,
        error: 'Display name contains disallowed characters or syntax.',
      };
    }
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(sanitizedAuthor)) {
      return {
        ok: false,
        status: 400,
        error:
          'Please do not enter an email address as your public display name.',
      };
    }
    authorName = sanitizedAuthor || 'Community Member';
  }

  return {
    ok: true,
    data: {
      categories: validCategories,
      details,
      isAnonymous,
      authorName,
    },
  };
}

export function validateReportRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: true, data: { language: 'en', timeframe: 'all' } };
  }
  const rawLang = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'en';
  const rawTimeframe =
    typeof body.timeframe === 'string' ? body.timeframe.trim().toLowerCase() : 'all';

  if (!ALLOWED_LANGUAGES.has(rawLang)) {
    return {
      ok: false,
      status: 400,
      error: 'Unsupported report language. Choose en, pt, or es.',
    };
  }
  if (!ALLOWED_TIMEFRAMES.has(rawTimeframe)) {
    return {
      ok: false,
      status: 400,
      error: 'Unsupported timeframe. Choose all, 7d, or 30d.',
    };
  }
  return {
    ok: true,
    data: {
      language: rawLang,
      timeframe: rawTimeframe,
    },
  };
}

/**
 * Validates an optional user-supplied Gemini API key header (BYOK).
 * Rejects control characters or oversized values; never logs the key.
 */
export function validateUserGeminiKey(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length < 16 || trimmed.length > 256) return false;
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) return false;
  return trimmed;
}
