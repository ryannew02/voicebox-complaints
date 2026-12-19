import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { createComplaint } from '../complaintsService';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  CATEGORY_METADATA,
  VALIDATION,
  type ComplaintCategory,
  type PreparedMediaFile,
} from '../types';
import { formatFileSize, prepareMediaFile } from '../utils/mediaUpload';

interface SubmitComplaintPageProps {
  totalComplaints: number;
  onComplaintCreated: (complaintId: string) => void;
  onNavigateBoard: () => void;
  onNavigateAbout: () => void;
}

export function SubmitComplaintPage({
  totalComplaints,
  onComplaintCreated,
  onNavigateBoard,
  onNavigateAbout,
}: SubmitComplaintPageProps) {
  const [selectedCategories, setSelectedCategories] = useState<
    ComplaintCategory[]
  >([]);
  const [details, setDetails] = useState('');
  const [mediaFiles, setMediaFiles] = useState<PreparedMediaFile[]>([]);
  const [processingMedia, setProcessingMedia] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [isAnonymous, setIsAnonymous] = useState(true);
  const [authorName, setAuthorName] = useState('');
  // Invisible honeypot field to silently trap automated bots
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    categories: ComplaintCategory[];
    deleteCode: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaFilesRef = useRef<PreparedMediaFile[]>([]);
  mediaFilesRef.current = mediaFiles;

  const totalMediaBytes = mediaFiles.reduce((sum, f) => sum + f.sizeBytes, 0);

  useEffect(() => {
    return () => {
      for (const file of mediaFilesRef.current) {
        URL.revokeObjectURL(file.previewUrl);
      }
    };
  }, []);

  function toggleCategory(cat: ComplaintCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }

  async function handleIncomingFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setMediaNotice(null);
    setErrorMessage(null);

    const remainingSlots = VALIDATION.MEDIA_MAX_FILES - mediaFiles.length;
    if (remainingSlots <= 0) {
      setMediaNotice(
        `You can attach up to ${VALIDATION.MEDIA_MAX_FILES} photos or videos per complaint.`
      );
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
        if (runningBytes + result.sizeBytes > VALIDATION.MEDIA_MAX_TOTAL_BYTES) {
          URL.revokeObjectURL(result.previewUrl);
          errors.push(
            `"${result.fileName}" (${formatFileSize(result.sizeBytes)}) would exceed the ${formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)} total media limit per post.`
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
      errors.push(
        `Only ${VALIDATION.MEDIA_MAX_FILES} attachments are allowed per complaint (${skippedCount} extra file${skippedCount === 1 ? '' : 's'} skipped).`
      );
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

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setCopiedCode(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSubmittedInfo(null);
    setCopiedCode(false);

    if (selectedCategories.length < VALIDATION.CATEGORIES_MIN) {
      setErrorMessage(
        'Please select at least one category that describes your issue.'
      );
      return;
    }

    if (details.trim().length > VALIDATION.DETAILS_MAX) {
      setErrorMessage(
        `Additional details must be ${VALIDATION.DETAILS_MAX} characters or fewer.`
      );
      return;
    }

    if (totalMediaBytes > VALIDATION.MEDIA_MAX_TOTAL_BYTES) {
      setErrorMessage(
        `Total media size exceeds the ${formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)} limit per post.`
      );
      return;
    }

    if (processingMedia) {
      setErrorMessage(
        'Please wait while your selected photos or videos finish preparing.'
      );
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
            : authorName.trim() || 'Community Member',
          isAnonymous,
          honeypot,
        },
        (pct) => setUploadPercent(pct)
      );

      onComplaintCreated(result.id);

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
        deleteCode: result.deleteCode,
      });
    } catch (err) {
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

  return (
    <section aria-labelledby="submit-heading">
      <div className="page-header">
        <span className="page-kicker">Instant Community Reporting</span>
        <h1 id="submit-heading">File a complaint</h1>
        <p className="page-lead">
          No account or login needed. Select every category that applies, add
          optional details or photo/video evidence, and publish straight to the
          Public Complaints board.
        </p>
      </div>

      <div className="submit-layout">
        <div className="surface-card">
          <form
            id="complaint-form"
            className="form-stack"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* Invisible honeypot field — off-screen and ignored by humans & screen readers */}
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
                <span className="alert-title">Complaint published</span>
                <span>
                  Your report tagged{' '}
                  <strong>{submittedInfo.categories.join(', ')}</strong> is now
                  live on the Public Complaints page.
                </span>

                <div className="delete-code-card">
                  <div className="delete-code-header">
                    <strong>Save this code to delete your post later</strong>
                    <span className="delete-code-hint">
                      Works from any device &middot; Shown once only
                    </span>
                  </div>
                  <div className="delete-code-row">
                    <code
                      id="one-time-delete-code"
                      className="delete-code-value"
                    >
                      {submittedInfo.deleteCode}
                    </code>
                    <button
                      type="button"
                      id="copy-delete-code-btn"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCopyCode(submittedInfo.deleteCode)}
                    >
                      {copiedCode ? 'Copied!' : 'Copy code'}
                    </button>
                  </div>
                </div>

                <div className="alert-actions">
                  <button
                    type="button"
                    id="view-submitted-board-btn"
                    className="btn btn-primary btn-sm"
                    onClick={onNavigateBoard}
                  >
                    View Public Complaints
                  </button>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="alert alert-error" role="alert">
                <span className="alert-title">Unable to submit</span>
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="field-group">
              <div className="field-label-row">
                <span id="categories-group-label" className="field-label">
                  Categories <span className="required-pill">Select 1+</span>
                </span>
                <div className="selection-meta">
                  <span className="field-counter">
                    {selectedCategories.length} selected
                  </span>
                  {selectedCategories.length > 0 && (
                    <button
                      type="button"
                      className="text-action-btn"
                      onClick={() => setSelectedCategories([])}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div
                className="category-multiselect-grid"
                role="group"
                aria-labelledby="categories-group-label"
              >
                {CATEGORY_METADATA.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.value);
                  const slug = cat.value
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-');
                  return (
                    <button
                      key={cat.value}
                      id={`cat-option-${slug}`}
                      type="button"
                      className={`category-option-card tone-${cat.tone} ${
                        isSelected ? 'selected' : ''
                      }`}
                      aria-pressed={isSelected}
                      onClick={() => toggleCategory(cat.value)}
                    >
                      <span className="category-option-top">
                        <span className="category-dot" aria-hidden="true" />
                        <span className="category-option-name">
                          {cat.value}
                        </span>
                        <span
                          className={`category-check ${
                            isSelected ? 'checked' : ''
                          }`}
                          aria-hidden="true"
                        >
                          {isSelected ? '✓' : '+'}
                        </span>
                      </span>
                      <span className="category-option-desc">
                        {cat.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="complaint-details" className="field-label">
                  Additional details{' '}
                  <span className="optional-pill">Optional</span>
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
                placeholder="Add neighborhood or street name, when the issue began, how long it has lasted, or any extra context..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={VALIDATION.DETAILS_MAX}
              />
              <p className="field-hint">
                Avoid sharing private passwords, personal IDs, or full phone
                numbers on the public board.
              </p>
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="complaint-media-input" className="field-label">
                  Photos &amp; Videos{' '}
                  <span className="optional-pill">Optional</span>
                </label>
                <span className="field-counter">
                  {mediaFiles.length}/{VALIDATION.MEDIA_MAX_FILES} files &middot;{' '}
                  {formatFileSize(totalMediaBytes)}/
                  {formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)}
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
                    width="28"
                    height="28"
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
                    ? 'Preparing your media...'
                    : mediaFiles.length >= VALIDATION.MEDIA_MAX_FILES
                      ? 'Maximum 4 attachments reached'
                      : 'Drag & drop photos or videos here, or browse files'}
                </p>
                <p className="dropzone-sub">
                  JPG, PNG, WebP, GIF photos (auto-optimized) &middot; MP4,
                  WebM, MOV videos &middot; Max{' '}
                  {formatFileSize(VALIDATION.MEDIA_MAX_TOTAL_BYTES)} total per
                  post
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
                  Choose Photos or Videos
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
                          {file.kind === 'video' ? 'Video' : 'Photo'}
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
                <span>Post anonymously on the public board</span>
              </label>

              {!isAnonymous && (
                <div className="field-group">
                  <div className="field-label-row">
                    <label htmlFor="complaint-author" className="field-label">
                      Public display name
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
                    placeholder="Name or initials shown next to your complaint"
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
                      ? 'Uploading complaint & media...'
                      : 'Validating and publishing...'}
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
                Submitting as{' '}
                <strong>
                  {isAnonymous
                    ? 'Anonymous'
                    : authorName.trim() || 'Community Member'}
                </strong>
                . No login required &mdash; you&rsquo;ll get a deletion code
                after posting.
              </p>
              <button
                id="submit-complaint-btn"
                type="submit"
                className="btn btn-primary"
                disabled={submitting || processingMedia}
              >
                {submitting ? 'Publishing...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </div>

        <aside className="side-column" aria-label="Posting guidelines">
          <div className="side-note-card">
            <h2>How it works</h2>
            <ul className="guideline-list">
              <li>
                <strong>Zero sign-in:</strong> Publish immediately with no
                Google account or password needed.
              </li>
              <li>
                <strong>Private by design:</strong> No account IDs are exposed
                on public posts, so anonymous entries cannot be linked together.
              </li>
              <li>
                <strong>Delete anytime:</strong> Delete right away from this
                browser, or save your one-time deletion code to remove a post
                from any device.
              </li>
            </ul>
            <a
              href="/complaints"
              id="aside-browse-complaints-link"
              className="side-board-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigateBoard();
              }}
            >
              Browse all {totalComplaints}{' '}
              {totalComplaints === 1 ? 'complaint' : 'complaints'} &rarr;
            </a>
          </div>

          <div className="side-disclaimer-card">
            <h3>Independent Platform</h3>
            <p>
              VoiceBox is{' '}
              <strong>not sponsored by or affiliated with SABESP</strong> or any
              government agency. For active emergencies, please also report
              directly to official utility channels.
            </p>
            <a
              href="/about"
              id="aside-about-link"
              className="side-board-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigateAbout();
              }}
            >
              Read our mission &rarr;
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
