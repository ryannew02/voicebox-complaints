import { useEffect, useRef, useState } from 'react';
import { decodeVoiceTranscript } from '../complaintsService';
import { getStandaloneUrl, type SignInResult } from '../firebase';
import {
  getBcp47ForLanguage,
  getCategoryLabel,
  TRANSLATIONS,
} from '../i18n/translations';
import { type ComplaintCategory, type SupportedLanguage } from '../types';
import { UserGeminiKeyBar } from './UserGeminiKeyBar';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface VoiceComplaintRecorderProps {
  language: SupportedLanguage;
  disabled?: boolean;
  isSignedIn: boolean;
  userGeminiKey: string;
  onUpdateGeminiKey: (nextKey: string) => void;
  onRequestSignIn: () => Promise<SignInResult>;
  onDecoded: (result: {
    categories: ComplaintCategory[];
    details: string;
  }) => void;
}

export function VoiceComplaintRecorder({
  language,
  disabled = false,
  isSignedIn,
  userGeminiKey,
  onUpdateGeminiKey,
  onRequestSignIn,
  onDecoded,
}: VoiceComplaintRecorderProps) {
  const t = TRANSLATIONS[language].voice;
  const authT = TRANSLATIONS[language].auth;
  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<{
    message: string;
    needsStandalone: boolean;
  } | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filledCategories, setFilledCategories] = useState<
    ComplaintCategory[] | null
  >(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      clearTimer();
      if (recognitionRef.current) {
        cancelledRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors on unmount
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  async function handleUnlockSignIn() {
    setSigningIn(true);
    setSignInError(null);
    try {
      const result = await onRequestSignIn();
      if (!result.user && result.errorMessage) {
        setSignInError({
          message: result.errorMessage,
          needsStandalone: result.needsStandaloneBrowser,
        });
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function processTranscript(rawText: string) {
    const combined = rawText.trim();
    if (!combined) {
      setErrorMsg(t.errNoSpeech);
      return;
    }

    setIsDecoding(true);
    setErrorMsg(null);
    try {
      const decoded = await decodeVoiceTranscript(
        combined,
        language,
        userGeminiKey
      );
      setFilledCategories(decoded.categories);
      onDecoded({
        categories: decoded.categories,
        details: decoded.details,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.errDecodeFailed);
    } finally {
      setIsDecoding(false);
      finalTranscriptRef.current = '';
      interimTranscriptRef.current = '';
      setLiveTranscript('');
    }
  }

  function handleStartRecording() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || disabled || isDecoding || !isSignedIn) return;

    setErrorMsg(null);
    setFilledCategories(null);
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    cancelledRef.current = false;
    setLiveTranscript('');
    setElapsedSec(0);

    try {
      const recognition = new Ctor();
      recognition.lang = getBcp47ForLanguage(language);
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalTranscriptRef.current =
              `${finalTranscriptRef.current} ${text}`.trim();
          } else {
            interim = `${interim} ${text}`.trim();
          }
        }
        interimTranscriptRef.current = interim;
        setLiveTranscript(
          `${finalTranscriptRef.current} ${interim}`.trim()
        );
      };

      recognition.onerror = (event) => {
        if (cancelledRef.current) return;
        clearTimer();
        setIsRecording(false);
        recognitionRef.current = null;

        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          setErrorMsg(t.errMicDenied);
        } else if (event.error === 'no-speech') {
          setErrorMsg(t.errNoSpeech);
        } else if (event.error !== 'aborted') {
          setErrorMsg(t.errRecordingFailed);
        }
      };

      recognition.onend = () => {
        clearTimer();
        setIsRecording(false);
        recognitionRef.current = null;

        if (cancelledRef.current) {
          finalTranscriptRef.current = '';
          interimTranscriptRef.current = '';
          setLiveTranscript('');
          return;
        }

        const fullText =
          `${finalTranscriptRef.current} ${interimTranscriptRef.current}`.trim();
        if (fullText) {
          void processTranscript(fullText);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev + 1 >= 120) {
            recognition.stop();
            return 120;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      clearTimer();
      setIsRecording(false);
      setErrorMsg(t.errRecordingFailed);
    }
  }

  function handleStopAndFill() {
    if (!recognitionRef.current) return;
    cancelledRef.current = false;
    try {
      recognitionRef.current.stop();
    } catch {
      clearTimer();
      setIsRecording(false);
    }
  }

  function handleCancelRecording() {
    cancelledRef.current = true;
    clearTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    setLiveTranscript('');
    setElapsedSec(0);
    setIsRecording(false);
  }

  if (!isSignedIn) {
    return (
      <div
        className="voice-recorder-card voice-locked-card"
        role="region"
        aria-label={authT.voiceLockedTitle}
      >
        <div className="voice-recorder-top">
          <div className="voice-recorder-heading">
            <span className="voice-mic-badge locked-badge" aria-hidden="true">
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
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            <div>
              <div className="voice-title-row">
                <strong>{authT.voiceLockedTitle}</strong>
                <span className="voice-privacy-pill">{t.privacyBadge}</span>
              </div>
              <p className="voice-subtitle">{authT.voiceLockedBody}</p>
            </div>
          </div>

          <div className="voice-recorder-actions">
            <button
              type="button"
              id="voice-unlock-signin-btn"
              className="btn btn-primary btn-sm"
              disabled={signingIn}
              onClick={() => void handleUnlockSignIn()}
            >
              {authT.signInBtn}
            </button>
          </div>
        </div>

        {signInError && (
          <div className="voice-error-text" role="alert">
            <span>{signInError.message}</span>
            {signInError.needsStandalone && (
              <div style={{ marginTop: '0.4rem' }}>
                <a
                  href={getStandaloneUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  {authT.openStandaloneBtn}
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`voice-recorder-card ${isRecording ? 'is-recording' : ''} ${
        filledCategories ? 'is-filled' : ''
      }`}
      role="region"
      aria-label={t.title}
    >
      <div className="voice-recorder-top">
        <div className="voice-recorder-heading">
          <span className="voice-mic-badge" aria-hidden="true">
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
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </span>
          <div>
            <div className="voice-title-row">
              <strong>{t.title}</strong>
              <span className="voice-privacy-pill">{t.privacyBadge}</span>
            </div>
            <p className="voice-subtitle">{t.subtitle}</p>
          </div>
        </div>

        <div className="voice-recorder-actions">
          {!speechSupported ? (
            <span className="voice-unsupported-note">{t.unsupportedBrowser}</span>
          ) : isRecording ? (
            <>
              <span className="voice-timer" aria-live="off">
                <span className="voice-live-dot" aria-hidden="true" />
                {formatTimer(elapsedSec)}
              </span>
              <button
                type="button"
                id="voice-stop-fill-btn"
                className="btn btn-coral btn-sm"
                onClick={handleStopAndFill}
              >
                {t.stopAndFillBtn}
              </button>
              <button
                type="button"
                id="voice-cancel-btn"
                className="btn btn-ghost btn-sm"
                onClick={handleCancelRecording}
              >
                {t.cancelBtn}
              </button>
            </>
          ) : (
            <button
              type="button"
              id="voice-record-btn"
              className="btn btn-primary btn-sm"
              disabled={disabled || isDecoding}
              onClick={handleStartRecording}
            >
              {isDecoding
                ? t.decodingBtn
                : filledCategories
                  ? t.reRecordBtn
                  : t.recordBtn}
            </button>
          )}
        </div>
      </div>

      {isRecording && (
        <div className="voice-live-box" aria-live="polite">
          <span className="voice-live-label">{t.listeningLabel}</span>
          <p className="voice-live-text">
            {liveTranscript || t.listeningPlaceholder}
          </p>
        </div>
      )}

      {isDecoding && (
        <div className="voice-status-bar" role="status">
          {t.decodingStatus}
        </div>
      )}

      {filledCategories && !isRecording && !isDecoding && (
        <div className="voice-filled-banner" role="status">
          <strong>{t.filledTitle}</strong>{' '}
          <span>
            {t.filledBody(
              filledCategories
                .map((c) => getCategoryLabel(c, language))
                .join(', ')
            )}
          </span>
        </div>
      )}

      {errorMsg && (
        <p className="voice-error-text" role="alert">
          {errorMsg}
        </p>
      )}

      <UserGeminiKeyBar
        language={language}
        userGeminiKey={userGeminiKey}
        onUpdateKey={onUpdateGeminiKey}
        compact
      />

      <p className="voice-anonymity-footnote">{t.anonymityNote}</p>
    </div>
  );
}
