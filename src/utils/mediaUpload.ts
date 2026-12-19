import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  VALIDATION,
  type MediaKind,
  type PreparedMediaFile,
} from '../types';

function createMediaId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeFileName(name: string): string {
  const cleaned = name.trim().replace(/[^\w.\- ()]/g, '_');
  if (!cleaned) return 'attachment';
  return cleaned.slice(0, VALIDATION.MEDIA_FILENAME_MAX);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function base64ChunksToBlobUrl(chunks: string[], mimeType: string): string {
  const base64 = chunks.join('');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function compressImageBlob(file: File): Promise<{ blob: Blob; mimeType: string }> {
  // Keep small animated GIFs intact so animations are preserved.
  if (file.type === 'image/gif' && file.size <= 2 * 1024 * 1024) {
    return { blob: file, mimeType: 'image/gif' };
  }

  const img = await loadImageElement(file);
  const attempts = [
    { maxSide: 1440, quality: 0.82 },
    { maxSide: 1100, quality: 0.72 },
    { maxSide: 840, quality: 0.62 },
  ];

  const targetMime = 'image/jpeg';

  for (const attempt of attempts) {
    const scale = Math.min(1, attempt.maxSide / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const compressed = await canvasToBlob(canvas, targetMime, attempt.quality);
    if (compressed && compressed.size <= 2 * 1024 * 1024) {
      return { blob: compressed, mimeType: targetMime };
    }
  }

  throw new Error(
    `"${file.name}" is still too large after compression. Please pick a smaller image.`
  );
}

export async function prepareMediaFile(file: File): Promise<PreparedMediaFile> {
  const isImage = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type);
  const isVideo = (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(file.type);

  if (!isImage && !isVideo) {
    throw new Error(
      `Unsupported file format "${file.name}". Upload JPG, PNG, WebP, GIF images or MP4, WebM, MOV videos.`
    );
  }

  const kind: MediaKind = isImage ? 'image' : 'video';
  let finalBlob: Blob = file;
  let finalMime = file.type;

  if (isImage) {
    if (file.size > VALIDATION.IMAGE_MAX_RAW_BYTES) {
      throw new Error(
        `Image "${file.name}" exceeds the ${formatFileSize(VALIDATION.IMAGE_MAX_RAW_BYTES)} raw upload limit.`
      );
    }
    const compressed = await compressImageBlob(file);
    finalBlob = compressed.blob;
    finalMime = compressed.mimeType;
  } else {
    if (file.size > VALIDATION.VIDEO_MAX_BYTES) {
      throw new Error(
        `Video "${file.name}" is ${formatFileSize(file.size)}. Total media per post must stay within ${formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)}.`
      );
    }
  }

  return {
    id: createMediaId(),
    kind,
    mimeType: finalMime,
    fileName: sanitizeFileName(file.name),
    sizeBytes: finalBlob.size,
    blob: finalBlob,
    previewUrl: URL.createObjectURL(finalBlob),
  };
}
