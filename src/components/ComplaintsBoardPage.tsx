import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchMyUpvotedIds, setComplaintUpvote } from '../complaintsService';
import { getCategoryLabel, TRANSLATIONS } from '../i18n/translations';
import {
  sortComplaintsByTraction,
  type SortOrder,
} from '../../tractionRanking.js';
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
  onNavigateSubmit: () => void;
  onNavigateReport: () => void;
  isSignedIn: boolean;
  onRequestSignIn: () => Promise<unknown>;
}

interface UpvoteOverride {
  upvoted: boolean;
  count: number;
  pending: boolean;
}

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

function formatExpiryShort(
  date: Date | null,
  language: SupportedLanguage
): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  const locale =
    language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function ComplaintsBoardPage({
  language,
  complaints,
  loading,
  loadError,
  onNavigateSubmit,
  onNavigateReport,
  isSignedIn,
  onRequestSignIn,
}: ComplaintsBoardPageProps) {
  const t = TRANSLATIONS[language].board;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<
    ComplaintCategory[]
  >([]);
  const [mediaOnly, setMediaOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>('trending');

  // Upvote state: which reports the signed-in user has upvoted (from the server),
  // plus optimistic per-report overrides so clicks feel instant.
  const [myUpvotes, setMyUpvotes] = useState<Set<string>>(() => new Set());
  const [overrides, setOverrides] = useState<Record<string, UpvoteOverride>>({});
  const [upvoteError, setUpvoteError] = useState<string | null>(null);
  const checkedIdsRef = useRef<Set<string>>(new Set());

  // Load the user's existing upvotes for reports we haven't checked yet.
  useEffect(() => {
    if (!isSignedIn) {
      checkedIdsRef.current = new Set();
      setMyUpvotes(new Set());
      setOverrides({});
      return;
    }
    const unchecked = complaints
      .map((c) => c.id)
      .filter((id) => !checkedIdsRef.current.has(id));
    if (unchecked.length === 0) return;
    unchecked.forEach((id) => checkedIdsRef.current.add(id));
    let cancelled = false;
    fetchMyUpvotedIds(unchecked)
      .then((ids) => {
        if (cancelled || ids.length === 0) return;
        setMyUpvotes((prev) => new Set([...prev, ...ids]));
      })
      .catch(() => {
        // Non-fatal: buttons simply render un-highlighted until the next attempt.
        unchecked.forEach((id) => checkedIdsRef.current.delete(id));
      });
    return () => {
      cancelled = true;
    };
  }, [complaints, isSignedIn]);

  // Drop settled overrides once the live Firestore count has caught up.
  useEffect(() => {
    setOverrides((prev) => {
      let changed = false;
      const next: Record<string, UpvoteOverride> = {};
      for (const [id, ov] of Object.entries(prev)) {
        const live = complaints.find((c) => c.id === id);
        if (!ov.pending && (!live || live.upvoteCount === ov.count)) {
          changed = true;
          continue;
        }
        next[id] = ov;
      }
      return changed ? next : prev;
    });
  }, [complaints]);

  const handleUpvoteClick = useCallback(
    async (complaint: Complaint) => {
      if (!isSignedIn) {
        await onRequestSignIn();
        return;
      }
      const id = complaint.id;
      const current = overrides[id];
      if (current?.pending) return;

      const wasUpvoted = current?.upvoted ?? myUpvotes.has(id);
      const baseCount = current?.count ?? complaint.upvoteCount;
      const nextUpvoted = !wasUpvoted;

      setUpvoteError(null);
      setOverrides((prev) => ({
        ...prev,
        [id]: {
          upvoted: nextUpvoted,
          count: Math.max(0, baseCount + (nextUpvoted ? 1 : -1)),
          pending: true,
        },
      }));

      try {
        const result = await setComplaintUpvote(id, nextUpvoted);
        setMyUpvotes((prev) => {
          const next = new Set(prev);
          if (result.upvoted) next.add(id);
          else next.delete(id);
          return next;
        });
        setOverrides((prev) => ({
          ...prev,
          [id]: {
            upvoted: result.upvoted,
            count: result.upvoteCount,
            pending: false,
          },
        }));
      } catch (err) {
        setOverrides((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setUpvoteError(
          err instanceof Error && err.message
            ? err.message
            : 'Please try again.'
        );
      }
    },
    [isSignedIn, onRequestSignIn, overrides, myUpvotes]
  );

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

    return sortComplaintsByTraction(matched, sortOrder);
  }, [complaints, searchQuery, selectedCategories, mediaOnly, sortOrder, language]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || selectedCategories.length > 0 || mediaOnly;

  function resetAllFilters() {
    setSearchQuery('');
    setSelectedCategories([]);
    setMediaOnly(false);
  }

  return (
    <section aria-labelledby="board-heading">
      <div className="board-community-banner">
        <img
          src="/images/mural-ancestral.webp"
          alt={t.bannerAlt}
          className="community-banner-bg"
          loading="eager"
        />
        <div className="community-banner-scrim" aria-hidden="true" />
        <div className="page-header-row community-banner-inner">
          <div className="page-header">
            <span className="page-kicker banner-kicker">{t.kicker}</span>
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
      </div>

      <div
        className="water-safety-banner"
        role="note"
        style={{ marginBottom: '1.25rem' }}
      >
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

          <div className="controls-secondary-row">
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
                <option value="trending">{t.sortTrending}</option>
                <option value="mostUpvoted">{t.sortMostUpvoted}</option>
                <option value="newest">{t.sortNewest}</option>
                <option value="oldest">{t.sortOldest}</option>
              </select>
            </div>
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

      {upvoteError && (
        <div
          className="alert alert-error"
          role="alert"
          style={{ marginBottom: '1rem' }}
        >
          <span className="alert-title">{t.upvoteErrorTitle}</span>
          <span>{upvoteError}</span>
        </div>
      )}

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
          <div className="empty-state-art">
            <img
              src="/images/mural-community-care.webp"
              alt={t.emptyArtAlt}
              loading="lazy"
            />
          </div>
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
              const primaryTone = getCategoryTone(
                complaint.categories[0] ?? 'Other Water Issue'
              );
              const override = overrides[complaint.id];
              const upvoted = override?.upvoted ?? myUpvotes.has(complaint.id);
              const upvoteCount = override?.count ?? complaint.upvoteCount;
              const expiryLabel = formatExpiryShort(
                complaint.expiresAt,
                language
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

                    <div className="complaint-footer-actions">
                      <button
                        type="button"
                        id={`upvote-${complaint.id}`}
                        className={`upvote-btn${upvoted ? ' active' : ''}${
                          isSignedIn ? '' : ' locked'
                        }`}
                        aria-pressed={upvoted}
                        aria-label={t.upvoteAria(upvoteCount)}
                        title={isSignedIn ? undefined : t.upvoteSignInTooltip}
                        disabled={override?.pending}
                        onClick={() => void handleUpvoteClick(complaint)}
                      >
                        <svg
                          className="upvote-icon"
                          viewBox="0 0 24 24"
                          width="18"
                          height="18"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <path
                            d="M12 4 4 14h5v6h6v-6h5z"
                            fill={upvoted ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="upvote-label">
                          {upvoted ? t.upvotedLabel : t.upvoteLabel}
                        </span>
                        <span className="upvote-count">{upvoteCount}</span>
                      </button>

                      {expiryLabel && (
                        <span
                          className="retention-expiry-pill"
                          title={t.retentionBadge}
                        >
                          {t.expiresOnLabel(expiryLabel)}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
