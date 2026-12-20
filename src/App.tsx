import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { subscribeToComplaints } from './complaintsService';
import { AboutPage } from './components/AboutPage';
import { CommunityReportPage } from './components/CommunityReportPage';
import { ComplaintsBoardPage } from './components/ComplaintsBoardPage';
import { SubmitComplaintPage } from './components/SubmitComplaintPage';
import {
  auth,
  completeGoogleRedirectSignIn,
  getStandaloneUrl,
  isSignedInNonAnonymous,
  signInWithGoogle,
  signOutUser,
  type SignInResult,
} from './firebase';
import {
  BRAND_NAME,
  detectInitialLanguage,
  TRANSLATIONS,
  WHATSAPP_DISPLAY_NUMBER,
  WHATSAPP_E164_DIGITS,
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
    setAuthBanner(null);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute) => {
    const targetPath = getPathForRoute(nextRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    setAuthBanner(null);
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
    let active = true;
    void completeGoogleRedirectSignIn().then((result) => {
      if (!active || !result) return;
      if (!result.user && result.errorMessage) {
        setAuthBanner({
          message: result.errorMessage,
          needsStandalone: result.needsStandaloneBrowser,
        });
      }
    });
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setAuthUser(nextUser);
      setAuthLoading(false);
      if (isSignedInNonAnonymous(nextUser)) {
        setAuthBanner(null);
      }
    });
    return () => {
      active = false;
      unsubAuth();
    };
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
              <span className="nav-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="8" x2="12" y2="16" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
              </span>
              <span className="nav-label-full">{t.nav.submit}</span>
              <span className="nav-label-short">{t.navMobile.submit}</span>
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
              <span className="nav-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="8" y1="6" x2="20" y2="6" />
                  <line x1="8" y1="12" x2="20" y2="12" />
                  <line x1="8" y1="18" x2="20" y2="18" />
                  <circle cx="4" cy="6" r="1" fill="currentColor" />
                  <circle cx="4" cy="12" r="1" fill="currentColor" />
                  <circle cx="4" cy="18" r="1" fill="currentColor" />
                </svg>
              </span>
              <span className="nav-label-full">{t.nav.board}</span>
              <span className="nav-label-short">{t.navMobile.board}</span>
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
              <span className="nav-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="13" y2="17" />
                </svg>
              </span>
              <span className="nav-label-full">{t.nav.report}</span>
              <span className="nav-label-short">{t.navMobile.report}</span>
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
              <span className="nav-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="11" x2="12" y2="16" />
                  <circle cx="12" cy="7.5" r="0.8" fill="currentColor" />
                </svg>
              </span>
              <span className="nav-label-full">{t.nav.about}</span>
              <span className="nav-label-short">{t.navMobile.about}</span>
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
      </header>

      <div
        className="disclaimer-strip no-print"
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

      <main className="main-content">
        {authBanner && (
          <div
            className="alert alert-error alert-dismissible"
            role="alert"
            style={{ marginBottom: '1.1rem' }}
          >
            <div className="alert-header-row">
              <span>{authBanner.message}</span>
              <button
                type="button"
                className="alert-dismiss-btn"
                aria-label={t.auth.dismissBtn}
                onClick={() => setAuthBanner(null)}
              >
                &times;
              </button>
            </div>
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
            onRequestSignIn={handleSignIn}
            onNavigateBoard={() => navigate('board')}
          />
        ) : route === 'board' ? (
          <ComplaintsBoardPage
            language={language}
            complaints={complaints}
            loading={complaintsLoading}
            loadError={complaintsError}
            onNavigateSubmit={() => navigate('submit')}
            onNavigateReport={() => navigate('report')}
            isSignedIn={isSignedIn}
            onRequestSignIn={handleSignIn}
          />
        ) : route === 'report' ? (
          <CommunityReportPage
            language={language}
            totalComplaints={complaints.length}
            isSignedIn={isSignedIn}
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
        <div className="azulejo-divider" aria-hidden="true" />
        <div className="footer-inner">
          <p className="footer-brand">
            <strong>{t.disclaimer.footerBrand}</strong>
          </p>
          <p className="footer-whatsapp">
            <span>{t.whatsapp.footerLabel}</span>{' '}
            <a
              id="footer-whatsapp-link"
              href={`https://wa.me/${WHATSAPP_E164_DIGITS}?text=${encodeURIComponent(t.whatsapp.prefillText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-whatsapp-number"
            >
              {WHATSAPP_DISPLAY_NUMBER}
            </a>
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
