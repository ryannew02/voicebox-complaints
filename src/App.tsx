import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  fetchOwnedComplaintIds,
  subscribeToComplaints,
} from './complaintsService';
import { AboutPage } from './components/AboutPage';
import { CommunityReportPage } from './components/CommunityReportPage';
import { ComplaintsBoardPage } from './components/ComplaintsBoardPage';
import { SubmitComplaintPage } from './components/SubmitComplaintPage';
import {
  auth,
  getStandaloneUrl,
  getUserGeminiKey,
  isSignedInNonAnonymous,
  setUserGeminiKey,
  signInWithGoogle,
  signOutUser,
  type SignInResult,
} from './firebase';
import {
  BRAND_NAME,
  detectInitialLanguage,
  TRANSLATIONS,
} from './i18n/translations';
import {
  SUPPORTED_LANGUAGES,
  type Complaint,
  type SupportedLanguage,
} from './types';

type PageRoute = 'submit' | 'board' | 'report' | 'about';

function getRouteFromPath(pathname: string): PageRoute {
  if (pathname.startsWith('/complaints')) return 'board';
  if (pathname.startsWith('/report')) return 'report';
  if (pathname.startsWith('/about')) return 'about';
  return 'submit';
}

function getPathForRoute(route: PageRoute): string {
  switch (route) {
    case 'board':
      return '/complaints';
    case 'report':
      return '/report';
    case 'about':
      return '/about';
    default:
      return '/';
  }
}

export function App() {
  const [route, setRoute] = useState<PageRoute>(() =>
    getRouteFromPath(window.location.pathname)
  );
  const [language, setLanguage] = useState<SupportedLanguage>(() =>
    detectInitialLanguage()
  );
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBanner, setAuthBanner] = useState<{
    message: string;
    needsStandalone: boolean;
  } | null>(null);
  const [userGeminiKey, setUserGeminiKeyState] = useState<string>(() =>
    getUserGeminiKey()
  );

  const [ownedComplaintIds, setOwnedComplaintIds] = useState<Set<string>>(
    () => new Set()
  );
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(true);
  const [complaintsError, setComplaintsError] = useState<string | null>(null);

  const t = TRANSLATIONS[language];
  const isSignedIn = isSignedInNonAnonymous(authUser);

  const handleLanguageChange = useCallback((nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem('ondaclara_lang', nextLang);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleUpdateGeminiKey = useCallback((nextKey: string) => {
    setUserGeminiKey(nextKey);
    setUserGeminiKeyState(nextKey.trim());
  }, []);

  const handleSignIn = useCallback(async (): Promise<SignInResult> => {
    setAuthBanner(null);
    const result = await signInWithGoogle();
    if (!result.user && result.errorMessage) {
      setAuthBanner({
        message: result.errorMessage,
        needsStandalone: result.needsStandaloneBrowser,
      });
    }
    return result;
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setUserGeminiKeyState('');
    setAuthBanner(null);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute) => {
    const targetPath = getPathForRoute(nextRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    function handlePopState() {
      setRoute(getRouteFromPath(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.documentElement.lang =
      language === 'pt' ? 'pt-BR' : language === 'es' ? 'es' : 'en';
    document.title = t.pageTitles[route];
  }, [route, language, t]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setAuthUser(nextUser);
      setAuthLoading(false);
      if (isSignedInNonAnonymous(nextUser)) {
        setAuthBanner(null);
      }
      if (!nextUser) {
        setOwnedComplaintIds(new Set());
        return;
      }
      void fetchOwnedComplaintIds().then((ids) => {
        if (ids.length > 0) {
          setOwnedComplaintIds((prev) => {
            const merged = new Set(prev);
            for (const id of ids) merged.add(id);
            return merged;
          });
        }
      });
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    setComplaintsLoading(true);
    const unsubComplaints = subscribeToComplaints(
      (items) => {
        setComplaints(items);
        setComplaintsLoading(false);
        setComplaintsError(null);
      },
      (errMessage) => {
        setComplaintsError(errMessage);
        setComplaintsLoading(false);
      }
    );
    return () => unsubComplaints();
  }, []);

  const handleComplaintCreated = useCallback((complaintId: string) => {
    if (!auth.currentUser) return;
    setOwnedComplaintIds((prev) => {
      const next = new Set(prev);
      next.add(complaintId);
      return next;
    });
  }, []);

  const handleComplaintDeleted = useCallback((complaintId: string) => {
    setOwnedComplaintIds((prev) => {
      const next = new Set(prev);
      next.delete(complaintId);
      return next;
    });
  }, []);

  return (
    <div className="app-shell">
      <header className="site-header no-print">
        <div className="header-inner">
          <a
            href="/"
            id="brand-home-link"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              navigate('submit');
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12c2.5-3 5.5-3 8 0s5.5 3 8 0 4-3 4-3" />
                <path d="M2 17c2.5-3 5.5-3 8 0s5.5 3 8 0 4-3 4-3" />
              </svg>
            </span>
            <span className="brand-text">
              <span className="brand-name">{BRAND_NAME}</span>
              <span className="brand-sub">{t.brandSub}</span>
            </span>
          </a>

          <nav className="site-nav" aria-label="Primary navigation">
            <a
              href="/"
              id="nav-submit-link"
              className={`nav-link ${route === 'submit' ? 'active' : ''}`}
              aria-current={route === 'submit' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate('submit');
              }}
            >
              {t.nav.submit}
            </a>
            <a
              href="/complaints"
              id="nav-board-link"
              className={`nav-link ${route === 'board' ? 'active' : ''}`}
              aria-current={route === 'board' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate('board');
              }}
            >
              <span>{t.nav.board}</span>
              <span
                className="nav-count"
                aria-label={`${complaints.length} complaints`}
              >
                {complaints.length}
              </span>
            </a>
            <a
              href="/report"
              id="nav-report-link"
              className={`nav-link ${route === 'report' ? 'active' : ''}`}
              aria-current={route === 'report' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate('report');
              }}
            >
              {t.nav.report}
            </a>
            <a
              href="/about"
              id="nav-about-link"
              className={`nav-link ${route === 'about' ? 'active' : ''}`}
              aria-current={route === 'about' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate('about');
              }}
            >
              {t.nav.about}
            </a>
          </nav>

          <div className="header-right-tools">
            <div
              className="lang-switcher"
              role="group"
              aria-label={t.nav.languageLabel}
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  id={`lang-btn-${item.code}`}
                  type="button"
                  className={`lang-btn ${language === item.code ? 'active' : ''}`}
                  aria-pressed={language === item.code}
                  title={item.label}
                  onClick={() => handleLanguageChange(item.code)}
                >
                  {item.shortLabel}
                </button>
              ))}
            </div>

            {!authLoading &&
              (isSignedIn && authUser ? (
                <div className="header-auth-signed-in">
                  <span
                    className="user-chip"
                    title={authUser.displayName || 'Signed in'}
                  >
                    {authUser.displayName || 'Signed in'}
                  </span>
                  <button
                    type="button"
                    id="header-signout-btn"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleSignOut()}
                  >
                    {t.nav.signOut}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  id="header-signin-btn"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void handleSignIn()}
                >
                  {t.nav.signIn}
                </button>
              ))}
          </div>
        </div>

        <div
          className="disclaimer-strip"
          role="note"
          aria-label="Independence disclaimer"
        >
          <div className="disclaimer-strip-inner">
            <span className="disclaimer-pill">{t.disclaimer.badge}</span>
            <span>
              {t.disclaimer.stripPrefix}
              <strong>{t.disclaimer.stripStrong}</strong>.
            </span>
          </div>
        </div>
      </header>

      <main className="main-content">
        {authBanner && (
          <div
            className="alert alert-error"
            role="alert"
            style={{ marginBottom: '1.25rem' }}
          >
            <span>{authBanner.message}</span>
            {authBanner.needsStandalone && (
              <div className="alert-actions">
                <a
                  href={getStandaloneUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  {t.auth.openStandaloneBtn}
                </a>
              </div>
            )}
          </div>
        )}

        {route === 'submit' ? (
          <SubmitComplaintPage
            language={language}
            isSignedIn={isSignedIn}
            userGeminiKey={userGeminiKey}
            onUpdateGeminiKey={handleUpdateGeminiKey}
            onRequestSignIn={handleSignIn}
            onComplaintCreated={handleComplaintCreated}
            onNavigateBoard={() => navigate('board')}
          />
        ) : route === 'board' ? (
          <ComplaintsBoardPage
            language={language}
            complaints={complaints}
            loading={complaintsLoading}
            loadError={complaintsError}
            ownedComplaintIds={ownedComplaintIds}
            onComplaintDeleted={handleComplaintDeleted}
            onNavigateSubmit={() => navigate('submit')}
            onNavigateReport={() => navigate('report')}
          />
        ) : route === 'report' ? (
          <CommunityReportPage
            language={language}
            totalComplaints={complaints.length}
            isSignedIn={isSignedIn}
            userGeminiKey={userGeminiKey}
            onUpdateGeminiKey={handleUpdateGeminiKey}
            onRequestSignIn={handleSignIn}
            onNavigateSubmit={() => navigate('submit')}
          />
        ) : (
          <AboutPage
            language={language}
            totalComplaints={complaints.length}
            onNavigateSubmit={() => navigate('submit')}
            onNavigateBoard={() => navigate('board')}
            onNavigateReport={() => navigate('report')}
          />
        )}
      </main>

      <footer className="site-footer no-print">
        <div className="footer-inner">
          <p className="footer-brand">
            <strong>{t.disclaimer.footerBrand}</strong>
          </p>
          <p className="footer-water-safety">
            <strong>{t.disclaimer.waterSafetyBadge}:</strong>{' '}
            {t.disclaimer.waterSafetyText}
          </p>
          <p className="footer-disclaimer">{t.disclaimer.footerText}</p>
        </div>
      </footer>
    </div>
  );
}
