import { useMemo, useState, type FormEvent } from 'react';
import {
  deleteComplaintAsOwner,
  deleteComplaintWithCode,
} from '../complaintsService';
import { getCategoryLabel, TRANSLATIONS } from '../i18n/translations';
import {
  CATEGORY_METADATA,
  getCategoryTone,
  type Complaint,
  type ComplaintCategory,
  type SupportedLanguage,
} from '../types';
import { ComplaintMediaGallery } from './ComplaintMediaGallery';

interface ComplaintsBoardPageProps {
  language: SupportedLanguage;
  complaints: Complaint[];
  loading: boolean;
  loadError: string | null;
  ownedComplaintIds: Set<string>;
  onComplaintDeleted: (complaintId: string) => void;
  onNavigateSubmit: () => void;
  onNavigateReport: () => void;
}

type SortOrder = 'newest' | 'oldest';

function formatTimestamp(
  date: Date | null,
  language: SupportedLanguage,
  justNowLabel: string
): string {
  if (!date) return justNowLabel;
  const locale =
    language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : undefined;
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function ComplaintsBoardPage({
  language,
  complaints,
  loading,
  loadError,
  ownedComplaintIds,
  onComplaintDeleted,
  onNavigateSubmit,
  onNavigateReport,
}: ComplaintsBoardPageProps) {
  const t = TRANSLATIONS[language].board;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<
    ComplaintCategory[]
  >([]);
  const [mediaOnly, setMediaOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [codeDeleteId, setCodeDeleteId] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function toggleFilterCategory(cat: ComplaintCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = complaints.filter((item) => {
      if (selectedCategories.length > 0) {
        const hasMatch = item.categories.some((c) =>
          (selectedCategories as readonly string[]).includes(c)
        );
        if (!hasMatch) return false;
      }
      if (mediaOnly && item.media.length === 0) {
        return false;
      }
      if (!q) return true;
      return (
        item.details.toLowerCase().includes(q) ||
        (item.legacyTitle?.toLowerCase().includes(q) ?? false) ||
        item.authorName.toLowerCase().includes(q) ||
        item.categories.some(
          (c) =>
            c.toLowerCase().includes(q) ||
            getCategoryLabel(c, language).toLowerCase().includes(q)
        )
      );
    });

    if (sortOrder === 'oldest') {
      return [...matched].reverse();
    }
    return matched;
  }, [complaints, searchQuery, selectedCategories, mediaOnly, sortOrder, language]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || selectedCategories.length > 0 || mediaOnly;

  function resetAllFilters() {
    setSearchQuery('');
    setSelectedCategories([]);
    setMediaOnly(false);
  }

  async function handleConfirmOwnerDelete(id: string) {
    setActionError(null);
    setDeletingId(id);
    try {
      await deleteComplaintAsOwner(id);
      onComplaintDeleted(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not delete this complaint. Please try again.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCodeDeleteSubmit(
    event: FormEvent<HTMLFormElement>,
    id: string
  ) {
    event.preventDefault();
    setActionError(null);
    setDeletingId(id);
    try {
      await deleteComplaintWithCode(id, codeInput);
      onComplaintDeleted(id);
      setCodeDeleteId(null);
      setCodeInput('');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not verify deletion code. Please check the code and try again.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section aria-labelledby="board-heading">
      <div className="page-header-row">
        <div className="page-header">
          <span className="page-kicker">{t.kicker}</span>
          <h1 id="board-heading">{t.heading}</h1>
          <p className="page-lead">{t.lead}</p>
        </div>

        <div className="header-cta-group">
          <a
            href="/report"
            id="board-ai-report-btn"
            className="btn btn-primary"
            onClick={(e) => {
              e.preventDefault();
              onNavigateReport();
            }}
          >
            {t.generateReportBtn}
          </a>
          <a
            href="/"
            id="board-write-complaint-btn"
            className="btn btn-coral"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSubmit();
            }}
          >
            {t.fileComplaintBtn}
          </a>
        </div>
      </div>

      <div className="water-safety-banner" role="note" style={{ marginBottom: '1.25rem' }}>
        <span className="water-safety-badge">
          {TRANSLATIONS[language].disclaimer.waterSafetyBadge}
        </span>
        <span>{TRANSLATIONS[language].disclaimer.waterSafetyText}</span>
      </div>

      <div
        className="board-controls"
        role="region"
        aria-label="Filter complaints"
      >
        <div className="controls-top-row">
          <div className="search-wrap">
            <input
              id="complaints-search"
              type="search"
              className="text-input"
              placeholder={t.searchPlaceholder}
              aria-label={t.searchAria}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            id="filter-media-only-btn"
            className={`filter-chip media-toggle-chip ${mediaOnly ? 'active' : ''}`}
            aria-pressed={mediaOnly}
            onClick={() => setMediaOnly((prev) => !prev)}
          >
            {t.mediaOnlyBtn}
          </button>

          <div className="sort-wrap">
            <select
              id="complaints-sort"
              className="select-input"
              aria-label="Sort complaints"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            >
              <option value="newest">{t.sortNewest}</option>
              <option value="oldest">{t.sortOldest}</option>
            </select>
          </div>
        </div>

        <div
          className="category-filters"
          role="group"
          aria-label="Filter by water categories"
        >
          <button
            type="button"
            id="filter-cat-all"
            className={`filter-chip ${selectedCategories.length === 0 ? 'active' : ''}`}
            aria-pressed={selectedCategories.length === 0}
            onClick={() => setSelectedCategories([])}
          >
            {t.allCategories}
          </button>
          {CATEGORY_METADATA.map((cat) => {
            const isSelected = selectedCategories.includes(cat.value);
            const slug = cat.value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            return (
              <button
                key={cat.value}
                type="button"
                id={`filter-cat-${slug}`}
                className={`filter-chip tone-${cat.tone} ${
                  isSelected ? 'active' : ''
                }`}
                aria-pressed={isSelected}
                onClick={() => toggleFilterCategory(cat.value)}
              >
                <span className="chip-dot" aria-hidden="true" />
                <span>{getCategoryLabel(cat.value, language)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loadError && (
        <div
          className="alert alert-error"
          role="alert"
          style={{ marginBottom: '1rem' }}
        >
          <span className="alert-title">{t.loadErrorTitle}</span>
          <span>{loadError}</span>
        </div>
      )}

      {actionError && (
        <div
          className="alert alert-error"
          role="alert"
          style={{ marginBottom: '1rem' }}
        >
          <span className="alert-title">{t.actionErrorTitle}</span>
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div
          className="complaints-list"
          aria-busy="true"
          aria-label="Loading complaints"
        >
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyBody}</p>
          <button
            type="button"
            id="empty-submit-btn"
            className="btn btn-primary"
            onClick={onNavigateSubmit}
          >
            {t.emptyBtn}
          </button>
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="empty-state">
          <h2>{t.noMatchTitle}</h2>
          <p>{t.noMatchBody(complaints.length)}</p>
          <button
            type="button"
            id="clear-filters-btn"
            className="btn btn-secondary"
            onClick={resetAllFilters}
          >
            {t.resetFiltersBtn}
          </button>
        </div>
      ) : (
        <>
          <div className="complaints-meta-bar">
            <span>
              {t.showingMeta(
                filteredComplaints.length,
                complaints.length,
                selectedCategories.length
              )}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetAllFilters}
              >
                {t.clearFiltersBtn}
              </button>
            )}
          </div>

          <div className="complaints-list">
            {filteredComplaints.map((complaint) => {
              const isSameBrowserOwner = ownedComplaintIds.has(complaint.id);
              const isConfirmingOwner = confirmDeleteId === complaint.id;
              const isEnteringCode = codeDeleteId === complaint.id;
              const isDeleting = deletingId === complaint.id;
              const primaryTone = getCategoryTone(
                complaint.categories[0] ?? 'Other Water Issue'
              );

              return (
                <article
                  key={complaint.id}
                  className={`complaint-card accent-bar-${primaryTone}`}
                >
                  <div className="complaint-top">
                    <div
                      className="category-tags-wrap"
                      aria-label="Water complaint categories"
                    >
                      {complaint.categories.map((cat) => (
                        <span
                          key={cat}
                          className={`category-tag tone-${getCategoryTone(cat)}`}
                        >
                          <span className="chip-dot" aria-hidden="true" />
                          {getCategoryLabel(cat, language)}
                        </span>
                      ))}
                    </div>
                    <time
                      className="complaint-date"
                      dateTime={complaint.createdAt?.toISOString()}
                    >
                      {formatTimestamp(complaint.createdAt, language, t.justNow)}
                    </time>
                  </div>

                  {complaint.legacyTitle && (
                    <h2 className="complaint-title">{complaint.legacyTitle}</h2>
                  )}

                  {complaint.details ? (
                    <p className="complaint-body">{complaint.details}</p>
                  ) : (
                    <p className="complaint-body complaint-body-empty">
                      {t.noDetailsPlaceholder}
                    </p>
                  )}

                  {complaint.media.length > 0 && (
                    <ComplaintMediaGallery
                      complaintId={complaint.id}
                      media={complaint.media}
                    />
                  )}

                  <div className="complaint-footer">
                    <div className="complaint-footer-meta">
                      <span>
                        {t.postedBy}{' '}
                        <span className="complaint-author">
                          {complaint.authorName}
                        </span>
                      </span>
                      {complaint.media.length > 0 && (
                        <span className="media-count-pill">
                          {t.attachmentsCount(complaint.media.length)}
                        </span>
                      )}
                    </div>

                    <div className="delete-confirm-group">
                      {isSameBrowserOwner ? (
                        isConfirmingOwner ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={isDeleting}
                              onClick={() =>
                                handleConfirmOwnerDelete(complaint.id)
                              }
                            >
                              {isDeleting ? t.removingBtn : t.confirmDeleteBtn}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              {t.cancelBtn}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => {
                              setActionError(null);
                              setCodeDeleteId(null);
                              setConfirmDeleteId(complaint.id);
                            }}
                          >
                            {t.deleteBtn}
                          </button>
                        )
                      ) : !isEnteringCode ? (
                        <button
                          type="button"
                          className="btn btn-ghost delete-code-trigger"
                          onClick={() => {
                            setActionError(null);
                            setConfirmDeleteId(null);
                            setCodeInput('');
                            setCodeDeleteId(complaint.id);
                          }}
                        >
                          {t.deleteWithCodeBtn}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {isEnteringCode && (
                    <form
                      className="code-delete-form"
                      onSubmit={(e) => handleCodeDeleteSubmit(e, complaint.id)}
                    >
                      <label
                        htmlFor={`delete-code-${complaint.id}`}
                        className="code-delete-label"
                      >
                        {t.enterCodeLabel}
                      </label>
                      <div className="code-delete-controls">
                        <input
                          id={`delete-code-${complaint.id}`}
                          type="text"
                          className="text-input code-delete-input"
                          placeholder="OC-XXXX-XXXX-XXXX"
                          autoComplete="off"
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value)}
                          disabled={isDeleting}
                          required
                        />
                        <button
                          type="submit"
                          className="btn btn-danger"
                          disabled={isDeleting || !codeInput.trim()}
                        >
                          {isDeleting ? t.verifyingBtn : t.verifyDeleteBtn}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={isDeleting}
                          onClick={() => {
                            setCodeDeleteId(null);
                            setCodeInput('');
                          }}
                        >
                          {t.cancelBtn}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
