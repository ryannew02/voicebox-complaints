import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  fetchOwnedComplaintIds,
  subscribeToComplaints,
} from './complaintsService';
import { AboutPage } from './components/AboutPage';
import { ComplaintsBoardPage } from './components/ComplaintsBoardPage';
import { SubmitComplaintPage } from './components/SubmitComplaintPage';
import { auth } from './firebase';
import { type Complaint } from './types';

type PageRoute = 'submit' | 'board' | 'about';

function getRouteFromPath(pathname: string): PageRoute {
  if (pathname.startsWith('/complaints')) return 'board';
  if (pathname.startsWith('/about')) return 'about';
  return 'submit';
}

function getPathForRoute(route: PageRoute): string {
  switch (route) {
    case 'board':
      return '/complaints';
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
  const [ownedComplaintIds, setOwnedComplaintIds] = useState<Set<string>>(
    () => new Set()
  );

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(true);
  const [complaintsError, setComplaintsError] = useState<string | null>(null);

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
    if (route === 'board') {
      document.title = 'VoiceBox — Public Complaints';
    } else if (route === 'about') {
      document.title = 'VoiceBox — About Us';
    } else {
      document.title = 'VoiceBox — Submit a Complaint';
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      if (route === 'board') {
        metaDesc.setAttribute(
          'content',
          'Browse public utility and water complaints with photos and videos shared by the community on VoiceBox.'
        );
      } else if (route === 'about') {
        metaDesc.setAttribute(
          'content',
          'Learn about VoiceBox — our mission, the problem we solve, and our independence from SABESP and government agencies.'
        );
      } else {
        metaDesc.setAttribute(
          'content',
          'Report water and utility issues instantly without logging in — multiselect categories, details, and photo or video evidence on VoiceBox.'
        );
      }
    }
  }, [route]);

  // Silently restore same-browser ownership if this browser already has an anonymous session
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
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
            <span className="brand-text">
              <span className="brand-name">VoiceBox</span>
              <span className="brand-sub">Community Ledger</span>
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
              <span
                className="nav-count"
                aria-label={`${complaints.length} complaints`}
              >
                {complaints.length}
              </span>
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
              About Us
            </a>
          </nav>

          <div className="header-badge-wrap">
            <span className="no-login-pill" title="Post immediately with zero sign-in">
              No login required
            </span>
          </div>
        </div>

        <div
          className="disclaimer-strip"
          role="note"
          aria-label="Independence disclaimer"
        >
          <div className="disclaimer-strip-inner">
            <span className="disclaimer-pill">Independent</span>
            <span>
              VoiceBox is a community-run platform and is{' '}
              <strong>
                not affiliated with or sponsored by SABESP or any government
                agency
              </strong>
              .
            </span>
          </div>
        </div>
      </header>

      <main className="main-content">
        {route === 'submit' ? (
          <SubmitComplaintPage
            totalComplaints={complaints.length}
            onComplaintCreated={handleComplaintCreated}
            onNavigateBoard={() => navigate('board')}
            onNavigateAbout={() => navigate('about')}
          />
        ) : route === 'board' ? (
          <ComplaintsBoardPage
            complaints={complaints}
            loading={complaintsLoading}
            loadError={complaintsError}
            ownedComplaintIds={ownedComplaintIds}
            onComplaintDeleted={handleComplaintDeleted}
            onNavigateSubmit={() => navigate('submit')}
          />
        ) : (
          <AboutPage
            totalComplaints={complaints.length}
            onNavigateSubmit={() => navigate('submit')}
            onNavigateBoard={() => navigate('board')}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-brand">
            <strong>VoiceBox</strong> &mdash; Clear visibility for everyday
            utility issues, powered by residents.
          </p>
          <p className="footer-disclaimer">
            Disclaimer: VoiceBox is an independent community initiative and is
            not affiliated with, endorsed by, or sponsored by SABESP or any
            municipal, state, or federal government agency.
          </p>
        </div>
      </footer>
    </div>
  );
}
