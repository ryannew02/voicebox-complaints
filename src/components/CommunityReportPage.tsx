import { useCallback, useEffect, useRef, useState } from 'react';
import { generateCommunitySummaryReport } from '../complaintsService';
import { type SignInResult } from '../firebase';
import {
  BRAND_MOTTO,
  BRAND_NAME,
  getCategoryLabel,
  TRANSLATIONS,
} from '../i18n/translations';
import {
  getCategoryTone,
  type CommunityReportSummary,
  type SupportedLanguage,
} from '../types';
import { ReportShareModal } from './ReportShareModal';

interface CommunityReportPageProps {
  language: SupportedLanguage;
  totalComplaints: number;
  isSignedIn: boolean;
  onRequestSignIn: () => Promise<SignInResult>;
  onNavigateSubmit: () => void;
}

type ReportTimeframe = 'all' | '30d' | '7d';

function getInitialTimeframeFromUrl(): ReportTimeframe {
  if (typeof window === 'undefined') return 'all';
  try {
    const daysParam = Number(
      new URLSearchParams(window.location.search).get('days')
    );
    if (daysParam === 7) return '7d';
    if (daysParam === 30) return '30d';
  } catch {
    // Ignore URL parsing issues
  }
  return 'all';
}

export function CommunityReportPage({
  language,
  totalComplaints,
  isSignedIn,
  onRequestSignIn,
  onNavigateSubmit,
}: CommunityReportPageProps) {
  const t = TRANSLATIONS[language].report;
  const authT = TRANSLATIONS[language].auth;
  const discT = TRANSLATIONS[language].disclaimer;

  const [timeframe, setTimeframe] = useState<ReportTimeframe>(() =>
    getInitialTimeframeFromUrl()
  );
  const [summary, setSummary] = useState<CommunityReportSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [signingIn, setSigningIn] = useState(false);

  const showShareToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setShareToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setShareToast(null);
      toastTimerRef.current = null;
    }, 4800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadReport = useCallback(
    async (
      nextLang: SupportedLanguage,
      nextTimeframe: ReportTimeframe
    ) => {
      setLoading(true);
      setErrorMessage(null);
      setCopied(false);
      try {
        const result = await generateCommunitySummaryReport(
          nextLang,
          nextTimeframe
        );
        setSummary(result);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to generate community report right now.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.location.pathname.startsWith('/report')) return;
    const days = timeframe === '7d' ? '7' : '30';
    const nextUrl = `/report?days=${days}&lang=${language}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  }, [language, timeframe]);

  useEffect(() => {
    if (!isSignedIn) {
      setSummary(null);
      return;
    }
    if (totalComplaints > 0) {
      void loadReport(language, timeframe);
    } else {
      setSummary(null);
    }
  }, [isSignedIn, language, timeframe, totalComplaints, loadReport]);

  async function handleSignInClick() {
    setSigningIn(true);
    try {
      await onRequestSignIn();
    } finally {
      setSigningIn(false);
    }
  }

  async function handleCopyReport() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary.plainTextReport);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  }

  function handlePrintReport() {
    window.print();
  }

  const hasReport = Boolean(summary && summary.stats.totalComplaints > 0);



  return (
    <section className="report-page" aria-labelledby="report-heading">
      <div className="report-community-banner">
        <img
          src="/images/neighborhood-valley.webp"
          alt={t.bannerAlt}
          className="community-banner-bg no-print"
          loading="eager"
        />
        <div className="community-banner-scrim no-print" aria-hidden="true" />
        <div className="page-header-row community-banner-inner">
          <div className="page-header">
            <span className="page-kicker banner-kicker">{t.kicker}</span>
            <h1 id="report-heading">{t.heading}</h1>
            <p className="page-lead">{t.lead}</p>
          </div>
        </div>
      </div>

      <div className="water-safety-banner" role="note">
        <span className="water-safety-badge">{discT.waterSafetyBadge}</span>
        <span>{discT.waterSafetyText}</span>
      </div>

      {!isSignedIn ? (
        <div className="auth-lock-panel" role="region" aria-label={authT.reportLockedTitle}>
          <div className="auth-lock-icon" aria-hidden="true">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2>{authT.reportLockedTitle}</h2>
          <p>{authT.reportLockedBody}</p>
          <button
            type="button"
            id="report-unlock-signin-btn"
            className="btn btn-primary"
            disabled={signingIn}
            onClick={() => void handleSignInClick()}
          >
            {authT.signInBtn}
          </button>
        </div>
      ) : (
        <>
          <div
            className="report-toolbar no-print"
            role="region"
            aria-label="Report controls"
          >
            <div className="report-timeframe-group">
              <label htmlFor="report-timeframe-select" className="field-label">
                {t.timeframeLabel}
              </label>
              <select
                id="report-timeframe-select"
                className="select-input report-timeframe-select"
                value={timeframe}
                onChange={(e) =>
                  setTimeframe(e.target.value as ReportTimeframe)
                }
                disabled={loading}
              >
                <option value="all">{t.timeframeAll}</option>
                <option value="30d">{t.timeframe30d}</option>
                <option value="7d">{t.timeframe7d}</option>
              </select>
            </div>

            <div className="report-toolbar-actions">
              <button
                type="button"
                id="generate-ai-report-btn"
                className="btn btn-primary"
                disabled={loading}
                onClick={() => void loadReport(language, timeframe)}
              >
                {loading ? t.generatingBtn : t.generateBtn}
              </button>

              {hasReport && (
                <>
                  <button
                    type="button"
                    id="copy-report-btn"
                    className="btn btn-secondary"
                    onClick={() => void handleCopyReport()}
                  >
                    {copied ? t.copiedReportBtn : t.copyReportBtn}
                  </button>
                  <button
                    type="button"
                    id="print-report-btn"
                    className="btn btn-secondary"
                    onClick={handlePrintReport}
                  >
                    {t.printReportBtn}
                  </button>
                </>
              )}

              <button
                type="button"
                id="share-report-btn"
                className="btn btn-secondary btn-share-trigger"
                disabled={!hasReport || loading}
                onClick={() => setShareModalOpen(true)}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                <span>{t.shareBtn}</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="alert alert-error" role="alert">
              <span className="alert-title">{t.errorTitle}</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {loading ? (
            <div className="report-loading-stack" aria-busy="true">
              <div className="skeleton-card" />
              <div className="skeleton-card" />
            </div>
          ) : !summary || summary.stats.totalComplaints === 0 ? (
            <div className="empty-state">
              <h2>{t.emptyStateTitle}</h2>
              <p>{t.emptyStateBody}</p>
              <button
                type="button"
                id="report-empty-submit-btn"
                className="btn btn-primary"
                onClick={onNavigateSubmit}
              >
                {t.emptyStateBtn}
              </button>
            </div>
          ) : (
            <article
              className="report-document"
              aria-label={summary.report.title}
            >
              <header className="report-doc-header">
                <div className="report-doc-meta-top">
                  <span className="report-engine-badge">
                    {summary.engine === 'gemini-user-token'
                      ? t.engineGeminiUser
                      : t.engineAnalytics}
                  </span>
                  <span className="report-generated-date">
                    {t.generatedAtLabel}:{' '}
                    {new Intl.DateTimeFormat(
                      language === 'pt'
                        ? 'pt-BR'
                        : language === 'es'
                          ? 'es-ES'
                          : 'en-US',
                      {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }
                    ).format(new Date(summary.generatedAt))}
                  </span>
                </div>

                <h2 className="report-doc-title">{summary.report.title}</h2>
                <p className="report-doc-motto">
                  {BRAND_NAME} &mdash; &ldquo;{BRAND_MOTTO}&rdquo;
                </p>
                <div className="report-recipient-box">
                  <span className="report-recipient-label">
                    {t.sectionRecipient}:
                  </span>{' '}
                  <span>{summary.report.recipient}</span>
                </div>
              </header>

              <div className="report-stats-grid">
                <div className="report-stat-card">
                  <span className="report-stat-label">{t.statTotal}</span>
                  <strong className="report-stat-value">
                    {summary.stats.totalComplaints}
                  </strong>
                </div>
                <div className="report-stat-card">
                  <span className="report-stat-label">{t.statTopIssue}</span>
                  <strong className="report-stat-value stat-text">
                    {summary.stats.topCategory
                      ? getCategoryLabel(summary.stats.topCategory, language)
                      : t.noneYet}
                  </strong>
                </div>
                <div className="report-stat-card">
                  <span className="report-stat-label">{t.statMedia}</span>
                  <strong className="report-stat-value">
                    {summary.stats.totalPhotos + summary.stats.totalVideos}
                  </strong>
                </div>
                <div className="report-stat-card">
                  <span className="report-stat-label">{t.statWindow}</span>
                  <strong className="report-stat-value stat-text">
                    {summary.stats.dateRangeLabel}
                  </strong>
                </div>
              </div>

              <section className="report-section">
                <h3>{t.sectionExecutive}</h3>
                <p className="report-executive-text">
                  {summary.report.executiveSummary}
                </p>
              </section>

              <section className="report-section">
                <h3>{t.sectionBreakdown}</h3>
                <div className="report-breakdown-list">
                  {summary.stats.categoryBreakdown.map((item) => {
                    const tone = getCategoryTone(item.category);
                    return (
                      <div
                        key={item.category}
                        className={`report-bar-row tone-${tone}`}
                      >
                        <div className="report-bar-labels">
                          <span className="report-bar-name">
                            <span className="chip-dot" aria-hidden="true" />
                            {getCategoryLabel(item.category, language)}
                          </span>
                          <span className="report-bar-count">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="report-bar-track">
                          <div
                            className="report-bar-fill"
                            style={{
                              width: `${Math.max(4, item.percentage)}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="report-two-col">
                <section className="report-subcard subcard-priority">
                  <h3>{t.sectionPriority}</h3>
                  <ul className="report-bullet-list">
                    {summary.report.priorityConcerns.map((concern, idx) => (
                      <li key={idx}>{concern}</li>
                    ))}
                  </ul>
                </section>

                <section className="report-subcard subcard-actions">
                  <h3>{t.sectionActions}</h3>
                  <ol className="report-numbered-list">
                    {summary.report.recommendedActions.map((action, idx) => (
                      <li key={idx}>{action}</li>
                    ))}
                  </ol>
                </section>
              </div>

              <section className="report-section">
                <h3>{t.sectionObservations}</h3>
                <ul className="report-observations-list">
                  {summary.report.residentObservations.map((obs, idx) => (
                    <li key={idx}>{obs}</li>
                  ))}
                </ul>
              </section>

              <footer className="report-doc-footer">
                <p className="report-closing">
                  {summary.report.closingStatement}
                </p>
                <p className="report-safety-warning">
                  {summary.report.waterSafetyWarning}
                </p>
                <p className="report-disclaimer">{summary.report.disclaimer}</p>
              </footer>
            </article>
          )}
        </>
      )}

      {hasReport && summary && (
        <ReportShareModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          summary={summary}
          language={language}
          timeframe={timeframe}
          onToast={showShareToast}
          onError={(msg) => setErrorMessage(msg)}
        />
      )}

      {shareToast && (
        <div
          className="share-toast no-print"
          role="status"
          aria-live="polite"
        >
          <span className="share-toast-dot" aria-hidden="true">
            &#10003;
          </span>
          <span>{shareToast}</span>
          <button
            type="button"
            className="share-toast-close"
            aria-label={authT.dismissBtn}
            onClick={() => {
              if (toastTimerRef.current !== null) {
                window.clearTimeout(toastTimerRef.current);
                toastTimerRef.current = null;
              }
              setShareToast(null);
            }}
          >
            &times;
          </button>
        </div>
      )}
    </section>
  );
}
