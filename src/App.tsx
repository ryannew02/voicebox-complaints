import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { subscribeToComplaints } from './complaintsService';
import { ComplaintsBoardPage } from './components/ComplaintsBoardPage';
import { SubmitComplaintPage } from './components/SubmitComplaintPage';
import {
  auth,
  getStandaloneUrl,
  signInWithGoogle,
  signOutUser,
  type SignInResult,
} from './firebase';
import { type Complaint } from './types';

type PageRoute = 'submit' | 'board';

function getRouteFromPath(pathname: string): PageRoute {
  return pathname.startsWith('/complaints') ? 'board' : 'submit';
}

export function App() {
  const [route, setRoute] = useState<PageRoute>(() =>
    getRouteFromPath(window.location.pathname)
  );
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBanner, setAuthBanner] = useState<{
    message: string;
    needsStandalone: boolean;
  } | null>(null);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(true);
  const [complaintsError, setComplaintsError] = useState<string | null>(null);

  const navigate = useCallback((nextRoute: PageRoute) => {
    const targetPath = nextRoute === 'board' ? '/complaints' : '/';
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
    document.title =
      route === 'board'
        ? 'VoiceBox — Public Complaints'
        : 'VoiceBox — Submit a Complaint';

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        route === 'board'
          ? 'Read public text complaints submitted by users on VoiceBox.'
          : 'Submit a text complaint and publish it to the public complaints board on VoiceBox.'
      );
    }
  }, [route]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        setAuthBanner(null);
      }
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

  async function handleHeaderSignIn() {
    await handleSignIn();
  }

  async function handleSignOut() {
    await signOutUser();
  }

  return (
    <div className="app-shell">
      <header className="site-header">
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
              V
            </span>
            <span className="brand-name">VoiceBox</span>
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
              Submit Complaint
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
              <span>Public Complaints</span>
              <span className="nav-count" aria-label={`${complaints.length} complaints`}>
                {complaints.length}
              </span>
            </a>
          </nav>

          <div className="auth-controls">
            {authLoading ? null : user ? (
              <>
                <span className="user-chip" title={user.displayName || 'Signed in'}>
                  {user.displayName || 'Signed in'}
                </span>
                <button
                  type="button"
                  id="header-signout-btn"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                id="header-signin-btn"
                className="btn btn-secondary btn-sm"
                onClick={handleHeaderSignIn}
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {authBanner && route === 'board' && (
          <div
            className="alert alert-error"
            role="alert"
            style={{ marginBottom: '1.25rem' }}
          >
            <span className="alert-title">Sign-in required</span>
            <span>{authBanner.message}</span>
            {authBanner.needsStandalone && (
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

        {route === 'submit' ? (
          <SubmitComplaintPage
            user={user}
            totalComplaints={complaints.length}
            onRequestSignIn={handleSignIn}
            onNavigateBoard={() => navigate('board')}
          />
        ) : (
          <ComplaintsBoardPage
            complaints={complaints}
            loading={complaintsLoading}
            loadError={complaintsError}
            user={user}
            onNavigateSubmit={() => navigate('submit')}
          />
        )}
      </main>

      <footer className="site-footer">
        VoiceBox &mdash; Open Complaint Ledger
      </footer>
    </div>
  );
}
