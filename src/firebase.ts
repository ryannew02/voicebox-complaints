import { initializeApp } from 'firebase/app';
import {
  getToken as getFirebaseAppCheckToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import {
  getAuth,
  signInAnonymously,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Configure Firebase App Check (reCAPTCHA v3 by default, or reCAPTCHA Enterprise)
// when VITE_RECAPTCHA_SITE_KEY is provided at build time.
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim() || '';
const appCheckProviderType =
  import.meta.env.VITE_APPCHECK_PROVIDER === 'enterprise' ? 'enterprise' : 'v3';

let appCheckInstance: AppCheck | null = null;
if (recaptchaSiteKey && typeof window !== 'undefined') {
  const provider =
    appCheckProviderType === 'enterprise'
      ? new ReCaptchaEnterpriseProvider(recaptchaSiteKey)
      : new ReCaptchaV3Provider(recaptchaSiteKey);

  appCheckInstance = initializeAppCheck(app, {
    provider,
    isTokenAutoRefreshEnabled: true,
  });
}

export const isAppCheckConfigured = Boolean(appCheckInstance);

export async function getAppCheckToken(): Promise<string | null> {
  if (!appCheckInstance) return null;
  try {
    const result = await getFirebaseAppCheckToken(appCheckInstance, false);
    return result.token || null;
  } catch (err) {
    console.warn('App Check token unavailable:', err);
    return null;
  }
}

let pendingAnonymousSignIn: Promise<User> | null = null;

/**
 * Ensures the browser has a silent Firebase Anonymous Auth session without
 * showing any login UI. Concurrent calls share a single sign-in promise.
 */
export async function ensureAnonymousSession(): Promise<User> {
  if (auth.currentUser) {
    return auth.currentUser;
  }

  if (!pendingAnonymousSignIn) {
    pendingAnonymousSignIn = signInAnonymously(auth)
      .then((cred) => cred.user)
      .catch((err: unknown) => {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
          throw new Error(
            'Anonymous submissions are not enabled yet in Firebase Authentication. Enable the Anonymous sign-in provider in Firebase Console to allow zero-login posting.'
          );
        }
        throw err instanceof Error
          ? err
          : new Error('Unable to start an anonymous session. Please try again.');
      })
      .finally(() => {
        pendingAnonymousSignIn = null;
      });
  }

  return pendingAnonymousSignIn;
}

export async function getAnonymousIdToken(): Promise<string> {
  const user = await ensureAnonymousSession();
  return user.getIdToken();
}

/**
 * Attempts to obtain a silent Firebase Anonymous Auth ID token.
 * If the Anonymous provider is not yet enabled in Firebase Console, returns null
 * so zero-login posting still succeeds via server-side rate limiting and one-time
 * deletion codes instead of blocking the resident.
 */
export async function getOptionalAnonymousIdToken(): Promise<string | null> {
  try {
    const user = await ensureAnonymousSession();
    return await user.getIdToken();
  } catch (err) {
    console.warn('Silent Anonymous Auth unavailable, proceeding with code-only ownership:', err);
    return null;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      isAnonymous: u?.isAnonymous ?? null,
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
