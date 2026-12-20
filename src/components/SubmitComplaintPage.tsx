import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { createComplaint, DiscardedReportError } from '../complaintsService';
import { type SignInResult } from '../firebase';
import {
  getBcp47ForLanguage,
  getCategoryLabel,
  TRANSLATIONS,
  WHATSAPP_DISPLAY_NUMBER,
  WHATSAPP_E164_DIGITS,
} from '../i18n/translations';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  CATEGORY_METADATA,
  VALIDATION,
  type ComplaintCategory,
  type PreparedMediaFile,
  type SupportedLanguage,
} from '../types';
import { formatFileSize, prepareMediaFile } from '../utils/mediaUpload';
import { VoiceComplaintRecorder } from './VoiceComplaintRecorder';
import { WaterCategoryCard } from './WaterCategoryCard';

function formatExpirationDate(
  isoDate: string,
  language: SupportedLanguage
): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const locale =
    language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

interface SubmitComplaintPageProps {
  language: SupportedLanguage;
  isSignedIn: boolean;
  onRequestSignIn: () => Promise<SignInResult>;
  onNavigateBoard: () => void;
}

export function SubmitComplaintPage({
  language,
  isSignedIn,
  onRequestSignIn,
  onNavigateBoard,
}: SubmitComplaintPageProps) {
  const t = TRANSLATIONS[language].submit;
  const catStrings = TRANSLATIONS[language].categories;
  const speechSynthSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [selectedCategories, setSelectedCategories] = useState<
    ComplaintCategory[]
  >([]);
  const [speakingCategory, setSpeakingCategory] =
    useState<ComplaintCategory | null>(null);
  const [details, setDetails] = useState('');
  const [mediaFiles, setMediaFiles] = useState<PreparedMediaFile[]>([]);
  const [processingMedia, setProcessingMedia] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [isAnonymous, setIsAnonymous] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorIsWaterOnly, setErrorIsWaterOnly] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    categories: ComplaintCategory[];
    expiresAt: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaFilesRef = useRef<PreparedMediaFile[]>([]);
  mediaFilesRef.current = mediaFiles;

  const totalMediaBytes = mediaFiles.reduce((sum, f) => sum + f.sizeBytes, 0);

  useEffect(() => {
    return () => {
      for (const file of mediaFilesRef.current) {
        URL.revokeObjectURL(file.previewUrl);
      }
      if (speechSynthSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSynthSupported]);

  // Stop any playing speech cleanly when the user switches UI languages
  useEffect(() => {
    if (speechSynthSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingCategory(null);
  }, [language, speechSynthSupported]);

  function toggleCategory(cat: ComplaintCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }

  function handleSpeakCategory(cat: ComplaintCategory) {
    if (!speechSynthSupported) return;

    if (speakingCategory === cat) {
      window.speechSynthesis.cancel();
      setSpeakingCategory(null);
      return;
    }

    window.speechSynthesis.cancel();
    const label = catStrings[cat];
    const utterance = new window.SpeechSynthesisUtterance(label);
    utterance.lang = getBcp47ForLanguage(language);
    utterance.rate = 0.95;

    utterance.onstart = () => setSpeakingCategory(cat);
    utterance.onend = () =>
      setSpeakingCategory((current) => (current === cat ? null : current));
    utterance.onerror = () =>
      setSpeakingCategory((current) => (current === cat ? null : current));

    setSpeakingCategory(cat);
    window.speechSynthesis.speak(utterance);
  }

  async function handleIncomingFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setMediaNotice(null);
    setErrorMessage(null);

    const remainingSlots = VALIDATION.MEDIA_MAX_FILES - mediaFiles.length;
    if (remainingSlots <= 0) {
      setMediaNotice(t.dropzoneMaxReached);
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    const skippedCount = fileList.length - incoming.length;

    setProcessingMedia(true);
    const errors: string[] = [];
    const prepared: PreparedMediaFile[] = [];
    let runningBytes = totalMediaBytes;

    for (const rawFile of incoming) {
      try {
        const result = await prepareMediaFile(rawFile);
        if (
          runningBytes + result.sizeBytes >
          VALIDATION.MEDIA_MAX_TOTAL_BYTES
        ) {
          URL.revokeObjectURL(result.previewUrl);
          errors.push(
            `"${result.fileName}" (${formatFileSize(result.sizeBytes)}): ${t.errMediaLimit(formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES))}`
          );
          continue;
        }
        runningBytes += result.sizeBytes;
        prepared.push(result);
      } catch (err) {
        errors.push(
          err instanceof Error
            ? err.message
            : `Could not process "${rawFile.name}".`
        );
      }
    }

    if (prepared.length > 0) {
      setMediaFiles((prev) => [...prev, ...prepared]);
    }

    if (skippedCount > 0) {
      errors.push(`${t.dropzoneMaxReached} (+${skippedCount})`);
    }

    if (errors.length > 0) {
      setMediaNotice(errors.join(' '));
    }

    setProcessingMedia(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    void handleIncomingFiles(event.target.files);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    void handleIncomingFiles(event.dataTransfer.files);
  }

  function removeMediaFile(id: string) {
    setMediaFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
    setMediaNotice(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setErrorIsWaterOnly(false);
    setSubmittedInfo(null);

    if (selectedCategories.length < VALIDATION.CATEGORIES_MIN) {
      setErrorMessage(t.errSelectCategory);
      return;
    }

    if (details.trim().length > VALIDATION.DETAILS_MAX) {
      setErrorMessage(t.errDetailsLength(VALIDATION.DETAILS_MAX));
      return;
    }

    if (totalMediaBytes > VALIDATION.MEDIA_MAX_TOTAL_BYTES) {
      setErrorMessage(
        t.errMediaLimit(formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES))
      );
      return;
    }

    if (processingMedia) {
      setErrorMessage(t.errMediaProcessing);
      return;
    }

    setSubmitting(true);
    setUploadPercent(0);

    try {
      const categoriesSnapshot = [...selectedCategories];
      const result = await createComplaint(
        {
          categories: categoriesSnapshot,
          details,
          media: mediaFiles,
          authorName: isAnonymous
            ? 'Anonymous'
            : authorName.trim() || t.communityMemberLabel,
          isAnonymous,
          honeypot,
          language,
        },
        (pct) => setUploadPercent(pct)
      );

      for (const file of mediaFiles) {
        URL.revokeObjectURL(file.previewUrl);
      }
      setSelectedCategories([]);
      setDetails('');
      setMediaFiles([]);
      setMediaNotice(null);
      setHoneypot('');
      setSubmittedInfo({
        categories: categoriesSnapshot,
        expiresAt: result.expiresAt,
      });
    } catch (err) {
      setErrorIsWaterOnly(err instanceof DiscardedReportError);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not save your complaint. Please try again.'
      );
    } finally {
      setSubmitting(false);
      setUploadPercent(null);
    }
  }

  const wa = TRANSLATIONS[language].whatsapp;
  const whatsappHref = `https://wa.me/${WHATSAPP_E164_DIGITS}?text=${encodeURIComponent(wa.prefillText)}`;

  return (
    <section className="submit-section" aria-labelledby="submit-heading">
      <header className="submit-purpose-header">
        <span className="submit-purpose-badge">{t.communityBadge}</span>
        <h1 id="submit-heading">{t.heading}</h1>
        <p className="submit-purpose-line">{t.purposeLine}</p>
      </header>

      <div className="submit-single-column">
        <div className="surface-card">
          <form
            id="complaint-form"
            className="form-stack"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* Invisible honeypot field */}
            <div className="hp-field" aria-hidden="true">
              <label htmlFor="complaint-website">Website</label>
              <input
                id="complaint-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {submittedInfo && (
              <div className="alert alert-success" role="status">
                <span className="alert-title">{t.publishedTitle}</span>
                <span>
                  {t.publishedBodyPrefix}
                  <strong>
                    {submittedInfo.categories
                      .map((c) => getCategoryLabel(c, language))
                      .join(', ')}
                  </strong>
                  {t.publishedBodySuffix}
                </span>

                <div className="retention-notice-card" id="retention-notice">
                  <strong className="retention-notice-title">
                    {t.retentionNoticeTitle}
                  </strong>
                  <span className="retention-notice-body">
                    {t.retentionNoticeBody(
                      formatExpirationDate(submittedInfo.expiresAt, language)
                    )}
                  </span>
                </div>

                <div className="alert-actions">
                  <button
                    type="button"
                    id="view-submitted-board-btn"
                    className="btn btn-primary btn-sm"
                    onClick={onNavigateBoard}
                  >
                    {t.viewBoardBtn}
                  </button>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="alert alert-error" role="alert">
                <span className="alert-title">
                  {errorIsWaterOnly ? t.waterOnlyTitle : t.errorTitle}
                </span>
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="field-group">
              <div className="field-label-row">
                <span id="categories-group-label" className="field-label">
                  {t.categoriesLabel}{' '}
                  <span className="required-pill">{t.selectOnePlus}</span>
                </span>
                <div className="selection-meta">
                  <span className="field-counter">
                    {t.selectedCount(selectedCategories.length)}
                  </span>
                  {selectedCategories.length > 0 && (
                    <button
                      type="button"
                      className="text-action-btn"
                      onClick={() => setSelectedCategories([])}
                    >
                      {t.clearBtn}
                    </button>
                  )}
                </div>
              </div>

              <div
                className="category-infographic-grid"
                role="group"
                aria-labelledby="categories-group-label"
              >
                {CATEGORY_METADATA.map((cat) => {
                  const label = catStrings[cat.value];
                  return (
                    <WaterCategoryCard
                      key={cat.value}
                      category={cat.value}
                      label={label}
                      tone={cat.tone}
                      isSelected={selectedCategories.includes(cat.value)}
                      isSpeaking={speakingCategory === cat.value}
                      speechSupported={speechSynthSupported}
                      speakAriaLabel={t.speakCategoryAria(label)}
                      stopSpeakingAriaLabel={t.stopSpeakingAria(label)}
                      onToggle={() => toggleCategory(cat.value)}
                      onSpeak={() => handleSpeakCategory(cat.value)}
                    />
                  );
                })}
              </div>
            </div>

            <VoiceComplaintRecorder
              language={language}
              disabled={submitting}
              isSignedIn={isSignedIn}
              onRequestSignIn={onRequestSignIn}
              onDecoded={({ categories, details: decodedDetails }) => {
                setSelectedCategories(categories);
                setDetails(decodedDetails);
                setErrorMessage(null);
              }}
            />

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="complaint-details" className="field-label">
                  {t.detailsLabel}{' '}
                  <span className="optional-pill">{t.optionalBadge}</span>
                </label>
                <span
                  className={`field-counter ${
                    details.length > VALIDATION.DETAILS_MAX - 150
                      ? 'near-limit'
                      : ''
                  }`}
                >
                  {details.length}/{VALIDATION.DETAILS_MAX}
                </span>
              </div>
              <textarea
                id="complaint-details"
                name="details"
                className="textarea-input"
                placeholder={t.detailsPlaceholder}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={VALIDATION.DETAILS_MAX}
              />
              <p className="field-hint">{t.detailsHint}</p>
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="complaint-media-input" className="field-label">
                  {t.mediaLabel}{' '}
                  <span className="optional-pill">{t.optionalBadge}</span>
                </label>
                <span className="field-counter">
                  {t.filesCounter(
                    mediaFiles.length,
                    VALIDATION.MEDIA_MAX_FILES,
                    formatFileSize(totalMediaBytes),
                    formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)
                  )}
                </span>
              </div>

              <div
                className={`media-dropzone ${dragActive ? 'drag-active' : ''} ${
                  mediaFiles.length >= VALIDATION.MEDIA_MAX_FILES
                    ? 'at-limit'
                    : ''
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  id="complaint-media-input"
                  type="file"
                  className="media-file-input"
                  accept={ALLOWED_MEDIA_MIME_TYPES.join(',')}
                  multiple
                  disabled={
                    processingMedia ||
                    mediaFiles.length >= VALIDATION.MEDIA_MAX_FILES
                  }
                  onChange={handleFileChange}
                />
                <div className="dropzone-icon" aria-hidden="true">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </div>
                <p className="dropzone-title">
                  {processingMedia
                    ? t.dropzonePreparing
                    : mediaFiles.length >= VALIDATION.MEDIA_MAX_FILES
                      ? t.dropzoneMaxReached
                      : t.dropzonePrompt}
                </p>
                <p className="dropzone-sub">
                  {t.dropzoneSub(
                    formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)
                  )}
                </p>
                <button
                  type="button"
                  id="browse-media-btn"
                  className="btn btn-secondary btn-sm"
                  disabled={
                    processingMedia ||
                    mediaFiles.length >= VALIDATION.MEDIA_MAX_FILES
                  }
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t.chooseMediaBtn}
                </button>
              </div>

              {mediaNotice && (
                <p className="media-warning-text" role="alert">
                  {mediaNotice}
                </p>
              )}

              {mediaFiles.length > 0 && (
                <div
                  className="media-preview-grid"
                  aria-label="Selected attachments"
                >
                  {mediaFiles.map((file) => (
                    <div key={file.id} className="media-preview-card">
                      {file.kind === 'image' ? (
                        <img
                          src={file.previewUrl}
                          alt={file.fileName}
                          className="media-preview-thumb"
                        />
                      ) : (
                        <video
                          src={file.previewUrl}
                          controls
                          muted
                          playsInline
                          className="media-preview-thumb"
                        />
                      )}
                      <div className="media-preview-info">
                        <span
                          className={`media-kind-pill ${
                            file.kind === 'video' ? 'pill-video' : 'pill-photo'
                          }`}
                        >
                          {file.kind === 'video' ? t.videoBadge : t.photoBadge}
                        </span>
                        <span
                          className="media-preview-name"
                          title={file.fileName}
                        >
                          {file.fileName}
                        </span>
                        <span className="media-preview-size">
                          {formatFileSize(file.sizeBytes)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="media-remove-btn"
                        aria-label={`Remove ${file.fileName}`}
                        onClick={() => removeMediaFile(file.id)}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="attribution-box">
              <label className="checkbox-row" htmlFor="complaint-anonymous">
                <input
                  id="complaint-anonymous"
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                <span>{t.anonymousCheckbox}</span>
              </label>

              {!isAnonymous && (
                <div className="field-group">
                  <div className="field-label-row">
                    <label htmlFor="complaint-author" className="field-label">
                      {t.displayNameLabel}
                    </label>
                    <span className="field-counter">
                      {authorName.length}/{VALIDATION.AUTHOR_MAX}
                    </span>
                  </div>
                  <input
                    id="complaint-author"
                    name="authorName"
                    type="text"
                    className="text-input"
                    placeholder={t.displayNamePlaceholder}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    maxLength={VALIDATION.AUTHOR_MAX}
                  />
                </div>
              )}
            </div>

            {submitting && uploadPercent !== null && (
              <div className="upload-progress-wrap" role="status">
                <div className="upload-progress-label">
                  <span>
                    {uploadPercent < 95
                      ? t.uploadingMedia
                      : t.validatingPublishing}
                  </span>
                  <span>{uploadPercent}%</span>
                </div>
                <div className="upload-progress-track">
                  <div
                    className="upload-progress-bar"
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="form-actions">
              <p className="submit-note">
                {t.submittingAsPrefix}
                <strong>
                  {isAnonymous
                    ? t.anonymousLabel
                    : authorName.trim() || t.communityMemberLabel}
                </strong>
                {t.submittingAsSuffix}
              </p>
              <button
                id="submit-complaint-btn"
                type="submit"
                className="btn btn-primary"
                disabled={submitting || processingMedia}
              >
                {submitting ? t.publishingBtn : t.submitBtn}
              </button>
            </div>
          </form>
        </div>

        <aside
          id="whatsapp-report-callout"
          className="whatsapp-report-card"
          aria-labelledby="whatsapp-report-title"
        >
          <div className="whatsapp-report-main">
            <div className="whatsapp-report-icon" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            </div>
            <div className="whatsapp-report-copy">
              <div className="whatsapp-report-top">
                <span className="whatsapp-temp-badge">{wa.badge}</span>
                <span className="whatsapp-phone-number">
                  {WHATSAPP_DISPLAY_NUMBER}
                </span>
              </div>
              <h2 id="whatsapp-report-title">{wa.title}</h2>
              <p>{wa.body}</p>
            </div>
          </div>
          <a
            id="whatsapp-report-link"
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp"
          >
            {wa.ctaBtn}
          </a>
        </aside>
      </div>
    </section>
  );
}
