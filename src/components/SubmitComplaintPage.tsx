import { useState, type FormEvent } from 'react';
import { type User } from 'firebase/auth';
import { createComplaint } from '../complaintsService';
import { getStandaloneUrl, type SignInResult } from '../firebase';
import {
  COMPLAINT_CATEGORIES,
  VALIDATION,
  type ComplaintCategory,
} from '../types';

interface SubmitComplaintPageProps {
  user: User | null;
  totalComplaints: number;
  onRequestSignIn: () => Promise<SignInResult>;
  onNavigateBoard: () => void;
}

export function SubmitComplaintPage({
  user,
  totalComplaints,
  onRequestSignIn,
  onNavigateBoard,
}: SubmitComplaintPageProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('General');
  const [body, setBody] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsStandaloneBrowser, setNeedsStandaloneBrowser] = useState(false);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);

  const trimmedTitleLen = title.trim().length;
  const trimmedBodyLen = body.trim().length;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setNeedsStandaloneBrowser(false);
    setSubmittedTitle(null);

    if (
      trimmedTitleLen < VALIDATION.TITLE_MIN ||
      trimmedTitleLen > VALIDATION.TITLE_MAX
    ) {
      setErrorMessage(
        `Please enter a brief subject between ${VALIDATION.TITLE_MIN} and ${VALIDATION.TITLE_MAX} characters.`
      );
      return;
    }

    if (
      trimmedBodyLen < VALIDATION.BODY_MIN ||
      trimmedBodyLen > VALIDATION.BODY_MAX
    ) {
      setErrorMessage(
        `Please describe your complaint using between ${VALIDATION.BODY_MIN} and ${VALIDATION.BODY_MAX} characters.`
      );
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        const signInResult = await onRequestSignIn();
        if (!signInResult.user) {
          setNeedsStandaloneBrowser(signInResult.needsStandaloneBrowser);
          setErrorMessage(
            signInResult.errorMessage ??
              'Please sign in with Google to publish your complaint.'
          );
          return;
        }
        activeUser = signInResult.user;
      }

      const savedTitle = title.trim();
      await createComplaint(
        {
          title: savedTitle,
          body,
          category,
          authorName: isAnonymous
            ? 'Anonymous'
            : authorName.trim() || activeUser.displayName?.trim() || 'Community Member',
          isAnonymous,
        },
        activeUser
      );

      setTitle('');
      setBody('');
      setCategory('General');
      setSubmittedTitle(savedTitle);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not save your complaint. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="submit-heading">
      <div className="page-header">
        <h1 id="submit-heading">File a complaint</h1>
        <p className="page-lead">
          Write down what went wrong. Once submitted, your complaint is stored and
          displayed on the public complaints page so others can read it.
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
            {submittedTitle && (
              <div className="alert alert-success" role="status">
                <span className="alert-title">Complaint published</span>
                <span>
                  &ldquo;{submittedTitle}&rdquo; is now live on the Public
                  Complaints page.
                </span>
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
                {needsStandaloneBrowser && (
                  <div className="alert-actions">
                    <a
                      href={getStandaloneUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Open in Browser to Sign In
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="field-row">
              <div className="field-group">
                <div className="field-label-row">
                  <label htmlFor="complaint-title" className="field-label">
                    Subject
                  </label>
                  <span
                    className={`field-counter ${
                      title.length > VALIDATION.TITLE_MAX - 15
                        ? 'near-limit'
                        : ''
                    }`}
                  >
                    {title.length}/{VALIDATION.TITLE_MAX}
                  </span>
                </div>
                <input
                  id="complaint-title"
                  name="title"
                  type="text"
                  className="text-input"
                  placeholder="Short summary of the issue"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={VALIDATION.TITLE_MAX}
                  required
                  autoComplete="off"
                />
              </div>

              <div className="field-group">
                <label htmlFor="complaint-category" className="field-label">
                  Category
                </label>
                <select
                  id="complaint-category"
                  name="category"
                  className="select-input"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ComplaintCategory)
                  }
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="complaint-body" className="field-label">
                  Complaint details
                </label>
                <span
                  className={`field-counter ${
                    body.length > VALIDATION.BODY_MAX - 150 ? 'near-limit' : ''
                  }`}
                >
                  {body.length}/{VALIDATION.BODY_MAX}
                </span>
              </div>
              <textarea
                id="complaint-body"
                name="body"
                className="textarea-input"
                placeholder="Describe what happened, when it occurred, and what should be fixed..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={VALIDATION.BODY_MAX}
                required
              />
              <p className="field-hint">
                Minimum {VALIDATION.BODY_MIN} characters. Avoid posting private
                passwords, phone numbers, or sensitive account details.
              </p>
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
                    placeholder={
                      user?.displayName || 'Name shown next to your complaint'
                    }
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    maxLength={VALIDATION.AUTHOR_MAX}
                  />
                </div>
              )}
            </div>

            <div className="form-actions">
              <p className="submit-note">
                {user
                  ? `Submitting as ${isAnonymous ? 'Anonymous' : authorName.trim() || user.displayName || 'Community Member'}.`
                  : 'You will be prompted to sign in with Google when submitting.'}
              </p>
              <button
                id="submit-complaint-btn"
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Publishing...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </div>

        <aside className="side-note-card" aria-label="Posting guidelines">
          <h2>How it works</h2>
          <ul className="guideline-list">
            <li>
              Every submitted complaint is saved and immediately visible to
              other visitors on the separate Public Complaints page.
            </li>
            <li>
              You can display your name or stay anonymous on the public board
              while keeping control to remove your own posts later.
            </li>
            <li>
              Keep entries clear and specific so readers can quickly understand
              the issue.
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
        </aside>
      </div>
    </section>
  );
}
