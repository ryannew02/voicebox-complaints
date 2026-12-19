import { useMemo, useState } from 'react';
import { type User } from 'firebase/auth';
import { deleteComplaint } from '../complaintsService';
import {
  COMPLAINT_CATEGORIES,
  type Complaint,
  type ComplaintCategory,
} from '../types';

interface ComplaintsBoardPageProps {
  complaints: Complaint[];
  loading: boolean;
  loadError: string | null;
  user: User | null;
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
  user,
  onNavigateSubmit,
}: ComplaintsBoardPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    ComplaintCategory | 'All'
  >('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = complaints.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    if (sortOrder === 'oldest') {
      return [...matched].reverse();
    }
    return matched;
  }, [complaints, searchQuery, selectedCategory, sortOrder]);

  async function handleConfirmDelete(id: string) {
    setActionError(null);
    setDeletingId(id);
    try {
      await deleteComplaint(id);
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

  return (
    <section aria-labelledby="board-heading">
      <div className="page-header-row">
        <div className="page-header">
          <h1 id="board-heading">Public complaints</h1>
          <p className="page-lead">
            Every complaint submitted by users is collected here in chronological
            order.
          </p>
        </div>

        <a
          href="/"
          id="board-write-complaint-btn"
          className="btn btn-primary"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSubmit();
          }}
        >
          File a Complaint
        </a>
      </div>

      <div className="board-controls" role="region" aria-label="Filter complaints">
        <div className="controls-top-row">
          <div className="search-wrap">
            <input
              id="complaints-search"
              type="search"
              className="text-input"
              placeholder="Search complaints by keyword, topic, or author..."
              aria-label="Search complaints"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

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

        <div className="category-filters" role="group" aria-label="Filter by category">
          <button
            type="button"
            id="filter-cat-all"
            className={`filter-chip ${selectedCategory === 'All' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('All')}
          >
            All
          </button>
          {COMPLAINT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              id={`filter-cat-${cat.toLowerCase()}`}
              className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <span className="alert-title">Could not load complaints</span>
          <span>{loadError}</span>
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <span className="alert-title">Action failed</span>
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="complaints-list" aria-busy="true" aria-label="Loading complaints">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <h2>No complaints yet</h2>
          <p>
            Be the first to share an issue. Submitted complaints will appear here
            for everyone to view.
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
            No entries matched your current search or category filter. Try
            clearing the filters to view all {complaints.length} complaints.
          </p>
          <button
            type="button"
            id="clear-filters-btn"
            className="btn btn-secondary"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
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
            </span>
            {(searchQuery || selectedCategory !== 'All') && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="complaints-list">
            {filteredComplaints.map((complaint) => {
              const isOwner = Boolean(user && user.uid === complaint.ownerId);
              const isConfirming = confirmDeleteId === complaint.id;
              const isDeleting = deletingId === complaint.id;

              return (
                <article
                  key={complaint.id}
                  className="complaint-card"
                  aria-labelledby={`complaint-title-${complaint.id}`}
                >
                  <div className="complaint-top">
                    <span className="category-tag">{complaint.category}</span>
                    <time
                      className="complaint-date"
                      dateTime={complaint.createdAt?.toISOString()}
                    >
                      {formatTimestamp(complaint.createdAt)}
                    </time>
                  </div>

                  <h2
                    id={`complaint-title-${complaint.id}`}
                    className="complaint-title"
                  >
                    {complaint.title}
                  </h2>

                  <p className="complaint-body">{complaint.body}</p>

                  <div className="complaint-footer">
                    <span>
                      Posted by{' '}
                      <span className="complaint-author">
                        {complaint.authorName}
                      </span>
                    </span>

                    {isOwner && (
                      <div className="delete-confirm-group">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={isDeleting}
                              onClick={() => handleConfirmDelete(complaint.id)}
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
                            onClick={() => setConfirmDeleteId(complaint.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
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
