import { type MouseEvent } from 'react';
import { type CategoryTone, type ComplaintCategory } from '../types';

function CategoryPictogram({ category }: { category: ComplaintCategory }) {
  switch (category) {
    case 'Water Outage':
      return (
        <svg
          className="category-pictogram"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
        >
          {/* Soft ocean halo */}
          <circle cx="40" cy="40" r="36" fill="#EFF6FF" />
          {/* Faucet handle & pipe */}
          <rect x="26" y="14" width="22" height="5" rx="2.5" fill="#1D4ED8" />
          <rect x="34" y="18" width="6" height="8" rx="1.5" fill="#64748B" />
          <path
            d="M14 27h30c7.5 0 13 5.5 13 13v4H47v-4c0-2.2-1.8-4-4-4H14v-9Z"
            fill="#475569"
          />
          <rect x="12" y="25" width="6" height="13" rx="2" fill="#334155" />
          <rect x="45" y="42" width="14" height="4" rx="2" fill="#334155" />
          {/* Dry / crossed-out water droplet */}
          <path
            d="M52 50c0 0-8 9.2-8 14.5a8 8 0 0 0 16 0C60 59.2 52 50 52 50Z"
            fill="#BFDBFE"
            stroke="#1D4ED8"
            strokeWidth="2.2"
          />
          {/* Bold red prohibition slash */}
          <circle
            cx="52"
            cy="60"
            r="14"
            fill="rgba(254, 226, 226, 0.55)"
            stroke="#DC2626"
            strokeWidth="3.5"
          />
          <line
            x1="42"
            y1="50"
            x2="62"
            y2="70"
            stroke="#DC2626"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'Low Water Pressure':
      return (
        <svg
          className="category-pictogram"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
        >
          {/* Soft sky halo */}
          <circle cx="40" cy="40" r="36" fill="#E0F2FE" />
          {/* Faucet */}
          <rect x="24" y="13" width="20" height="5" rx="2.5" fill="#0284C7" />
          <rect x="31" y="17" width="6" height="7" rx="1.5" fill="#64748B" />
          <path
            d="M14 25h28c6.5 0 11 4.5 11 11v4h-9v-4c0-1.8-1.4-3-3-3H14v-8Z"
            fill="#475569"
          />
          <rect x="12" y="23" width="5" height="12" rx="2" fill="#334155" />
          <rect x="42" y="38" width="13" height="3.5" rx="1.75" fill="#334155" />
          {/* Tiny weak trickle drops */}
          <path
            d="M48.5 45c0 0-3.2 4.2-3.2 6.4a3.2 3.2 0 1 0 6.4 0c0-2.2-3.2-6.4-3.2-6.4Z"
            fill="#38BDF8"
            stroke="#0284C7"
            strokeWidth="1.6"
          />
          <path
            d="M48.5 58c0 0-2.6 3.5-2.6 5.3a2.6 2.6 0 1 0 5.2 0c0-1.8-2.6-5.3-2.6-5.3Z"
            fill="#7DD3FC"
            stroke="#0284C7"
            strokeWidth="1.5"
          />
          {/* Downward low-pressure gauge indicator */}
          <rect
            x="16"
            y="45"
            width="16"
            height="24"
            rx="4"
            fill="#FFFFFF"
            stroke="#0284C7"
            strokeWidth="2"
          />
          <rect x="19" y="61" width="10" height="5" rx="1.5" fill="#F59E0B" />
          <path
            d="M24 48v9m0 0-3.5-3.5M24 57l3.5-3.5"
            stroke="#EA580C"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'Water Quality':
      return (
        <svg
          className="category-pictogram"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
        >
          {/* Warm amber halo */}
          <circle cx="40" cy="40" r="36" fill="#FEF3C7" />
          {/* Rising odor waves */}
          <path
            d="M29 18c-2-2.5 2-5 0-7.5M40 16c-2-2.5 2-5 0-7.5M51 18c-2-2.5 2-5 0-7.5"
            stroke="#65A30D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Glass outline */}
          <path
            d="M21 24h38l-4.5 44a4 4 0 0 1-4 3.6H29.5a4 4 0 0 1-4-3.6L21 24Z"
            fill="#FFFFFF"
            stroke="#334155"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Murky brown/amber wavy water inside glass */}
          <path
            d="M24.2 40c5-3 10 3 15.8 0s10.8 3 15.8 0l-3 26.8a2.5 2.5 0 0 1-2.5 2.2H29.7a2.5 2.5 0 0 1-2.5-2.2L24.2 40Z"
            fill="#B45309"
          />
          <path
            d="M24.2 40c5-3 10 3 15.8 0s10.8 3 15.8 0l-.8 7.5c-5 2-10-2-15 0s-10 2-15 0L24.2 40Z"
            fill="#D97706"
          />
          {/* Visible sediment particles */}
          <circle cx="33" cy="54" r="2.2" fill="#451A03" />
          <circle cx="45" cy="59" r="2.6" fill="#451A03" />
          <circle cx="38" cy="63" r="1.8" fill="#78350F" />
          <circle cx="48" cy="50" r="1.7" fill="#78350F" />
          {/* Caution badge */}
          <path
            d="M61 48l10 18H51l10-18Z"
            fill="#FACC15"
            stroke="#92400E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line
            x1="61"
            y1="54.5"
            x2="61"
            y2="60.5"
            stroke="#78350F"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="61" cy="63.5" r="1.3" fill="#78350F" />
        </svg>
      );

    case 'Other Water Issue':
    default:
      return (
        <svg
          className="category-pictogram"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
        >
          {/* Soft teal halo */}
          <circle cx="40" cy="40" r="36" fill="#CCFBF1" />
          {/* Vibrant blue-teal water drop */}
          <path
            d="M38 12C38 12 17 35 17 48.5C17 60.4 26.4 70 38 70C49.6 70 59 60.4 59 48.5C59 35 38 12 38 12Z"
            fill="#0D9488"
            stroke="#115E59"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Glossy water highlight */}
          <path
            d="M27 48c0-6.5 4-14.5 7.5-20"
            stroke="#99F6E4"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Bold coral/amber question badge */}
          <circle
            cx="57"
            cy="55"
            r="14"
            fill="#EA580C"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <path
            d="M53.5 51.5a3.7 3.7 0 0 1 7.1 1.4c0 2.2-2.6 2.8-3.5 4.2"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="57" cy="62" r="1.8" fill="#FFFFFF" />
        </svg>
      );
  }
}

interface WaterCategoryCardProps {
  category: ComplaintCategory;
  label: string;
  tone: CategoryTone;
  isSelected: boolean;
  isSpeaking: boolean;
  speechSupported: boolean;
  speakAriaLabel: string;
  stopSpeakingAriaLabel: string;
  onToggle: () => void;
  onSpeak: () => void;
}

export function WaterCategoryCard({
  category,
  label,
  tone,
  isSelected,
  isSpeaking,
  speechSupported,
  speakAriaLabel,
  stopSpeakingAriaLabel,
  onToggle,
  onSpeak,
}: WaterCategoryCardProps) {
  const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  function handleSpeakerClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    onSpeak();
  }

  return (
    <div
      className={`category-infographic-card tone-${tone} ${
        isSelected ? 'selected' : ''
      }`}
    >
      {/* Selected checkmark badge in top-left */}
      {isSelected && (
        <span className="infographic-check-badge" aria-hidden="true">
          ✓
        </span>
      )}

      {/* Read-aloud speaker button in top-right (stops propagation so selection does not toggle) */}
      {speechSupported && (
        <button
          type="button"
          id={`cat-speak-${slug}`}
          className={`category-speak-btn ${isSpeaking ? 'speaking' : ''}`}
          aria-label={isSpeaking ? stopSpeakingAriaLabel : speakAriaLabel}
          aria-pressed={isSpeaking}
          title={isSpeaking ? stopSpeakingAriaLabel : speakAriaLabel}
          onClick={handleSpeakerClick}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        </button>
      )}

      {/* Main touch-friendly card trigger */}
      <button
        id={`cat-option-${slug}`}
        type="button"
        className="category-infographic-trigger"
        aria-pressed={isSelected}
        onClick={onToggle}
      >
        <CategoryPictogram category={category} />
        <span className="infographic-card-label">{label}</span>
      </button>
    </div>
  );
}
