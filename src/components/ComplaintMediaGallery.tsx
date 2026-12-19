import { useEffect, useState } from 'react';
import {
  subscribeToComplaintMedia,
  type LoadedMediaItem,
} from '../complaintsService';
import { type ComplaintMediaMeta } from '../types';
import { formatFileSize } from '../utils/mediaUpload';

interface ComplaintMediaGalleryProps {
  complaintId: string;
  media: ComplaintMediaMeta[];
}

export function ComplaintMediaGallery({
  complaintId,
  media,
}: ComplaintMediaGalleryProps) {
  const [items, setItems] = useState<LoadedMediaItem[]>(() =>
    media.map((meta) => ({ meta, url: null, ready: false }))
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<{
    url: string;
    fileName: string;
  } | null>(null);

  useEffect(() => {
    if (media.length === 0) return;
    setLoadError(null);
    const unsub = subscribeToComplaintMedia(
      complaintId,
      media,
      (loaded) => setItems(loaded),
      (err) => setLoadError(err)
    );
    return () => unsub();
  }, [complaintId, media]);

  useEffect(() => {
    if (!lightboxItem) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setLightboxItem(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxItem]);

  if (media.length === 0) return null;

  return (
    <div className="complaint-media-section" aria-label="Attached media">
      {loadError && (
        <p className="media-load-error" role="alert">
          {loadError}
        </p>
      )}

      <div
        className={`complaint-media-grid count-${Math.min(items.length, 4)}`}
      >
        {items.map(({ meta, url, ready }) => (
          <div key={meta.id} className="complaint-media-tile">
            {!ready || !url ? (
              <div
                className="media-loading-placeholder"
                aria-label={`Loading ${meta.fileName}`}
              >
                <span className="media-loading-badge">
                  Loading {meta.kind === 'video' ? 'video' : 'photo'}...
                </span>
              </div>
            ) : meta.kind === 'image' ? (
              <button
                type="button"
                className="media-image-btn"
                onClick={() =>
                  setLightboxItem({ url, fileName: meta.fileName })
                }
                aria-label={`View full size image ${meta.fileName}`}
              >
                <img
                  src={url}
                  alt={meta.fileName}
                  className="complaint-media-image"
                  loading="lazy"
                />
                <span className="media-kind-pill pill-photo">Photo</span>
              </button>
            ) : (
              <div className="media-video-wrap">
                <video
                  src={url}
                  controls
                  playsInline
                  preload="metadata"
                  className="complaint-media-video"
                />
                <div className="media-video-meta">
                  <span className="media-kind-pill pill-video">Video</span>
                  <span className="media-file-caption" title={meta.fileName}>
                    {meta.fileName} ({formatFileSize(meta.sizeBytes)})
                  </span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {lightboxItem && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.fileName}
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="lightbox-close-btn"
              onClick={() => setLightboxItem(null)}
              aria-label="Close image preview"
            >
              &times;
            </button>
            <img
              src={lightboxItem.url}
              alt={lightboxItem.fileName}
              className="lightbox-image"
            />
            <p className="lightbox-caption">{lightboxItem.fileName}</p>
          </div>
        </div>
      )}
    </div>
  );
}
