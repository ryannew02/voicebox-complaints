import { useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import { type SupportedLanguage } from '../types';

interface UserGeminiKeyBarProps {
  language: SupportedLanguage;
  userGeminiKey: string;
  onUpdateKey: (nextKey: string) => void;
  compact?: boolean;
}

export function UserGeminiKeyBar({
  language,
  userGeminiKey,
  onUpdateKey,
  compact = false,
}: UserGeminiKeyBarProps) {
  const t = TRANSLATIONS[language].auth;
  const [draft, setDraft] = useState(userGeminiKey);
  const [expanded, setExpanded] = useState(!userGeminiKey && !compact);

  const hasKey = Boolean(userGeminiKey.trim());

  function handleSave() {
    const cleaned = draft.trim();
    onUpdateKey(cleaned);
    if (cleaned) {
      setExpanded(false);
    }
  }

  function handleClear() {
    setDraft('');
    onUpdateKey('');
    setExpanded(true);
  }

  return (
    <div className={`gemini-key-bar ${compact ? 'compact' : ''}`}>
      <div className="gemini-key-top">
        <div className="gemini-key-title-wrap">
          <span className="gemini-key-title">{t.geminiKeyTitle}</span>
          {hasKey && (
            <span className="gemini-key-active-badge">
              {t.geminiKeyActiveBadge}
            </span>
          )}
        </div>
        <div className="gemini-key-toggle-actions">
          {hasKey && !expanded && (
            <>
              <button
                type="button"
                className="text-action-btn"
                onClick={() => {
                  setDraft(userGeminiKey);
                  setExpanded(true);
                }}
              >
                {t.geminiKeySaveBtn}
              </button>
              <button
                type="button"
                className="text-action-btn danger-text"
                onClick={handleClear}
              >
                {t.geminiKeyClearBtn}
              </button>
            </>
          )}
          {!hasKey && compact && (
            <button
              type="button"
              className="text-action-btn"
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? t.geminiKeyClearBtn : t.geminiKeySaveBtn}
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="gemini-key-form">
          <div className="gemini-key-input-row">
            <input
              type="password"
              className="text-input gemini-key-input"
              placeholder={t.geminiKeyPlaceholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (draft.trim()) handleSave();
                }
              }}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!draft.trim()}
              onClick={handleSave}
            >
              {t.geminiKeySaveBtn}
            </button>
            {hasKey && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleClear}
              >
                {t.geminiKeyClearBtn}
              </button>
            )}
          </div>
          <p className="gemini-key-hint">
            {t.geminiKeyHint}{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.geminiKeyGetLink}
            </a>
          </p>
          <p className="gemini-key-optional">{t.geminiKeyOptionalNote}</p>
        </div>
      )}
    </div>
  );
}
