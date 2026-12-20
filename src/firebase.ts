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
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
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

// Per-session user Gemini API key storage (sessionStorage only; cleared on sign-out)
const USER_GEMINI_KEY_STORAGE = 'ondaclara_user_gemini_key';

export function getUserGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(USER_GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setUserGeminiKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = key.trim();
    if (!cleaned) {
      window.sessionStorage.removeItem(USER_GEMINI_KEY_STORAGE);
    } else {
      window.sessionStorage.setItem(USER_GEMINI_KEY_STORAGE, cleaned);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function clearUserGeminiKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(USER_GEMINI_KEY_STORAGE);
  } catch {
    // Ignore storage restrictions
  }
}

export function isSignedInNonAnonymous(user: User | null): boolean {
  return Boolean(user && !user.isAnonymous);
}

export function getStandaloneUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface SignInResult {
  user: User | null;
  needsStandaloneBrowser: boolean;
  errorMessage: string | null;
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

export async function completeGoogleRedirectSignIn(): Promise<SignInResult | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result || !result.user) {
      return null;
    }
    return {
      user: result.user,
      needsStandaloneBrowser: false,
      errorMessage: null,
    };
  } catch (err: unknown) {
    return {
      user: null,
      needsStandaloneBrowser: false,
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Could not complete Google Sign-In. Please try again.',
    };
  }
}

export async function signInWithGoogle(): Promise<SignInResult> {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { user: null, needsStandaloneBrowser: false, errorMessage: null };
  }

  const provider = new GoogleAuthProvider();
  try {
    const credential = await signInWithPopup(auth, provider);
    return {
      user: credential.user,
      needsStandaloneBrowser: false,
      errorMessage: null,
    };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    if (isEmbeddedPreview()) {
      if (POPUP_FALLBACK_CODES.has(code)) {
        return {
          user: null,
          needsStandaloneBrowser: true,
          errorMessage:
            code === 'auth/unauthorized-domain'
              ? 'Sign-in domain is still finishing setup or blocked in this frame. Open OndaClara in a full browser tab to sign in with Google.'
              : 'The Google sign-in window could not complete here. Open OndaClara in a full browser tab to sign in.',
        };
      }
      return {
        user: null,
        needsStandaloneBrowser: true,
        errorMessage:
          'The Google sign-in window could not complete here. Open OndaClara in a full browser tab to sign in.',
      };
    }

    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return {
        user: null,
        needsStandaloneBrowser: false,
        errorMessage: null,
      };
    }

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      try {
        await signInWithRedirect(auth, provider);
        return {
          user: null,
          needsStandaloneBrowser: false,
          errorMessage: null,
        };
      } catch {
        return {
          user: null,
          needsStandaloneBrowser: false,
          errorMessage:
            'Pop-ups are blocked in this browser. Please allow pop-ups or try again.',
        };
      }
    }

    if (code === 'auth/unauthorized-domain') {
      return {
        user: null,
        needsStandaloneBrowser: false,
        errorMessage:
          'Sign-in domain is still finishing setup. Please try again shortly.',
      };
    }

    return {
      user: null,
      needsStandaloneBrowser: false,
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Could not complete Google Sign-In. Please try again.',
    };
  }
}

export async function signOutUser(): Promise<void> {
  clearUserGeminiKey();
  await signOut(auth);
}

export async function getSignedInUserIdToken(): Promise<string> {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) {
    throw new Error('Please sign in with Google to use this feature.');
  }
  return u.getIdToken();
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
