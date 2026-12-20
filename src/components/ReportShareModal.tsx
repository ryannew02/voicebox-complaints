import { useEffect, useRef, useState } from 'react';
import {
  buildShareReportUrl,
  buildSocialShareSummary,
} from '../../shareMetadata.js';
import { getCategoryLabel, TRANSLATIONS } from '../i18n/translations';
import {
  type CommunityReportSummary,
  type SupportedLanguage,
} from '../types';
import {
  copyTextToClipboard,
  shareCommunityReportToInstagram,
} from '../utils/instagramStoryCard';

interface ReportShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: CommunityReportSummary;
  language: SupportedLanguage;
  timeframe: 'all' | '30d' | '7d';
  onToast: (message: string) => void;
  onError: (message: string) => void;
}

export function ReportShareModal({
  isOpen,
  onClose,
  summary,
  language,
  timeframe,
  onToast,
  onError,
}: ReportShareModalProps) {
  const t = TRANSLATIONS[language].report;
  const authT = TRANSLATIONS[language].auth;

  const [sharingInstagram, setSharingInstagram] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const shareUrl = buildShareReportUrl({
    baseUrl: typeof window !== 'undefined' ? window.location.origin : '',
    timeframe,
    language,
  });

  const primaryIssueLabel = summary.stats.topCategory
    ? getCategoryLabel(summary.stats.topCategory, language)
    : t.noneYet;

  const shortSummary = buildSocialShareSummary({
    summary,
    language,
    primaryIssueLabel,
  });

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shortSummary} ${shareUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortSummary)}&url=${encodeURIComponent(shareUrl)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(summary.report.title)}&body=${encodeURIComponent(`${shortSummary}\n\n${shareUrl}`)}`;

  async function handleInstagramClick() {
    if (sharingInstagram) return;
    setSharingInstagram(true);
    try {
      const outcome = await shareCommunityReportToInstagram(
        summary,
        language,
        shareUrl
      );
      if (outcome.method === 'cancelled') {
        return;
      }
      if (outcome.method === 'web-share') {
        onToast(t.shareToastShared);
      } else {
        onToast(
          outcome.captionCopied
            ? t.shareToastInstagramDesktop
            : t.shareToastInstagramDownloadedOnly
        );
      }
      onClose();
    } catch {
      onError(t.shareError);
    } finally {
      setSharingInstagram(false);
    }
  }

  async function handleCopyLink() {
    const ok = await copyTextToClipboard(shareUrl);
    if (!ok) {
      onError(t.shareError);
      return;
    }
    setLinkCopied(true);
    onToast(t.shareToastLinkCopied);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setLinkCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  }

  return (
    <div
      className="share-modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="share-modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="share-modal-header">
          <h2 id="share-modal-title">{t.shareModalTitle}</h2>
          <button
            type="button"
            id="share-modal-close-btn"
            className="share-modal-close"
            aria-label={authT.dismissBtn}
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <p className="share-modal-subtitle">{t.shareModalSubtitle}</p>

        <div className="share-platforms-row" role="group" aria-label={t.shareModalTitle}>
          <a
            id="share-platform-whatsapp"
            className="share-platform-item"
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="share-platform-circle platform-whatsapp" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.04 2a9.94 9.94 0 0 0-8.49 15.13L2 22l5-1.5A9.96 9.96 0 1 0 12.04 2Zm0 18.1a8.12 8.12 0 0 1-4.14-1.13l-.3-.18-2.97.89.9-2.9-.19-.3A8.12 8.12 0 1 1 12.04 20.1Zm4.45-6.08c-.24-.12-1.44-.71-1.66-.79s-.38-.12-.54.12-.62.79-.77.95-.28.18-.52.06a6.62 6.62 0 0 1-1.95-1.2 7.36 7.36 0 0 1-1.35-1.68c-.14-.24 0-.37.1-.49s.24-.28.36-.42a1.7 1.7 0 0 0 .24-.4.45.45 0 0 0 0-.42c-.06-.12-.54-1.31-.75-1.8s-.4-.41-.54-.42h-.46a.9.9 0 0 0-.65.3 2.72 2.72 0 0 0-.85 2c0 1.19.87 2.34 1 2.5s1.71 2.61 4.14 3.66a13.7 13.7 0 0 0 1.38.51 3.31 3.31 0 0 0 1.52.1 2.48 2.48 0 0 0 1.63-1.15 2 2 0 0 0 .14-1.15c-.06-.1-.22-.16-.46-.28Z" />
              </svg>
            </span>
            <span className="share-platform-label">{t.sharePlatformWhatsapp}</span>
          </a>

          <button
            type="button"
            id="share-platform-instagram"
            className="share-platform-item"
            disabled={sharingInstagram}
            aria-busy={sharingInstagram}
            onClick={() => void handleInstagramClick()}
          >
            <span className="share-platform-circle platform-instagram" aria-hidden="true">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </span>
            <span className="share-platform-label">
              {sharingInstagram
                ? t.shareInstagramPreparing
                : t.sharePlatformInstagram}
            </span>
          </button>

          <a
            id="share-platform-facebook"
            className="share-platform-item"
            href={facebookHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="share-platform-circle platform-facebook" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
              </svg>
            </span>
            <span className="share-platform-label">{t.sharePlatformFacebook}</span>
          </a>

          <a
            id="share-platform-x"
            className="share-platform-item"
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="share-platform-circle platform-x" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
              </svg>
            </span>
            <span className="share-platform-label">{t.sharePlatformX}</span>
          </a>

          <a
            id="share-platform-email"
            className="share-platform-item"
            href={emailHref}
          >
            <span className="share-platform-circle platform-email" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </span>
            <span className="share-platform-label">{t.sharePlatformEmail}</span>
          </a>
        </div>

        <div className="share-link-section">
          <label htmlFor="share-link-input" className="share-link-label">
            {t.shareCopyLinkLabel}
          </label>
          <div className="share-link-bar">
            <input
              id="share-link-input"
              type="text"
              className="share-link-input"
              readOnly
              value={shareUrl}
              aria-label={t.shareCopyLinkLabel}
              onFocus={(event) => event.currentTarget.select()}
            />
            <button
              type="button"
              id="share-copy-link-btn"
              className={`share-copy-btn${linkCopied ? ' copied' : ''}`}
              onClick={() => void handleCopyLink()}
            >
              {linkCopied ? t.shareCopiedBtn : t.shareCopyBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
