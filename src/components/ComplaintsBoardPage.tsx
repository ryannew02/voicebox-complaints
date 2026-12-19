import { useMemo, useState, type FormEvent } from 'react';
import {
  deleteComplaintAsOwner,
  deleteComplaintWithCode,
} from '../complaintsService';
import {
  CATEGORY_METADATA,
  getCategoryTone,
  type Complaint,
  type ComplaintCategory,
} from '../types';
import { ComplaintMediaGallery } from './ComplaintMediaGallery';

interface ComplaintsBoardPageProps {
  complaints: Complaint[];
  loading: boolean;
  loadError: string | null;
  ownedComplaintIds: Set<string>;
  onComplaintDeleted: (complaintId: string) => void;
  onNavigateSubmit: () => void;
}

type SortOrder = 'newest' | 'oldest';

function formatTimestamp(date: Date | null): string {
  if (!date) return 'Just now';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function ComplaintsBoardPage({
  complaints,
  loading,
  loadError,
  ownedComplaintIds,
  onComplaintDeleted,
  onNavigateSubmit,
}: ComplaintsBoardPageProps) {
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
        item.categories.some((c) => c.toLowerCase().includes(q))
      );
    });

    if (sortOrder === 'oldest') {
      return [...matched].reverse();
    }
    return matched;
  }, [complaints, searchQuery, selectedCategories, mediaOnly, sortOrder]);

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
          <span className="page-kicker">Open Public Feed</span>
          <h1 id="board-heading">Public complaints</h1>
          <p className="page-lead">
            Browse community-submitted utility reports, filter across multiple
            categories, and inspect attached photos or videos.
          </p>
        </div>

        <a
          href="/"
          id="board-write-complaint-btn"
          className="btn btn-coral"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSubmit();
          }}
        >
          File a Complaint
        </a>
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
              placeholder="Search by keyword, category, neighborhood, or author..."
              aria-label="Search complaints"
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
            With photos/videos
          </button>

          <div className="sort-wrap">
            <select
              id="complaints-sort"
              className="select-input"
              aria-label="Sort complaints"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        <div
          className="category-filters"
          role="group"
          aria-label="Filter by categories (multiselect)"
        >
          <button
            type="button"
            id="filter-cat-all"
            className={`filter-chip ${selectedCategories.length === 0 ? 'active' : ''}`}
            aria-pressed={selectedCategories.length === 0}
            onClick={() => setSelectedCategories([])}
          >
            All Categories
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
                <span>{cat.value}</span>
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
          <span className="alert-title">Could not load complaints</span>
          <span>{loadError}</span>
        </div>
      )}

      {actionError && (
        <div
          className="alert alert-error"
          role="alert"
          style={{ marginBottom: '1rem' }}
        >
          <span className="alert-title">Action failed</span>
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
          <h2>No complaints yet</h2>
          <p>
            Be the first to document an issue. Submitted reports with categories
            and photos or videos will appear here for the community.
          </p>
          <button
            type="button"
            id="empty-submit-btn"
            className="btn btn-primary"
            onClick={onNavigateSubmit}
          >
            Submit the First Complaint
          </button>
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="empty-state">
          <h2>No matching complaints</h2>
          <p>
            No entries matched your selected categories or search filter. Reset
            filters to browse all {complaints.length} complaints.
          </p>
          <button
            type="button"
            id="clear-filters-btn"
            className="btn btn-secondary"
            onClick={resetAllFilters}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="complaints-meta-bar">
            <span>
              Showing {filteredComplaints.length} of {complaints.length}{' '}
              {complaints.length === 1 ? 'complaint' : 'complaints'}
              {selectedCategories.length > 0 &&
                ` · ${selectedCategories.length} categor${selectedCategories.length === 1 ? 'y' : 'ies'} selected`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetAllFilters}
              >
                Clear filters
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
                complaint.categories[0] ?? 'Other'
              );

              return (
                <article
                  key={complaint.id}
                  className={`complaint-card accent-bar-${primaryTone}`}
                >
                  <div className="complaint-top">
                    <div
                      className="category-tags-wrap"
                      aria-label="Complaint categories"
                    >
                      {complaint.categories.map((cat) => (
                        <span
                          key={cat}
                          className={`category-tag tone-${getCategoryTone(cat)}`}
                        >
                          <span className="chip-dot" aria-hidden="true" />
                          {cat}
                        </span>
                      ))}
                    </div>
                    <time
                      className="complaint-date"
                      dateTime={complaint.createdAt?.toISOString()}
                    >
                      {formatTimestamp(complaint.createdAt)}
                    </time>
                  </div>

                  {complaint.legacyTitle && (
                    <h2 className="complaint-title">{complaint.legacyTitle}</h2>
                  )}

                  {complaint.details ? (
                    <p className="complaint-body">{complaint.details}</p>
                  ) : (
                    <p className="complaint-body complaint-body-empty">
                      No additional written details provided.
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
                        Posted by{' '}
                        <span className="complaint-author">
                          {complaint.authorName}
                        </span>
                      </span>
                      {complaint.media.length > 0 && (
                        <span className="media-count-pill">
                          {complaint.media.length}{' '}
                          {complaint.media.length === 1
                            ? 'attachment'
                            : 'attachments'}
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
                              {isDeleting ? 'Removing...' : 'Confirm delete'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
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
                            Delete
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
                          Delete with code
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
                        Enter one-time deletion code:
                      </label>
                      <div className="code-delete-controls">
                        <input
                          id={`delete-code-${complaint.id}`}
                          type="text"
                          className="text-input code-delete-input"
                          placeholder="VB-XXXX-XXXX-XXXX"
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
                          {isDeleting ? 'Verifying...' : 'Delete Post'}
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
                          Cancel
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
