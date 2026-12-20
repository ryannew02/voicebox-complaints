import {
  TRANSLATIONS,
  WHATSAPP_DISPLAY_NUMBER,
  WHATSAPP_E164_DIGITS,
} from '../i18n/translations';
import { type SupportedLanguage } from '../types';

interface AboutPageProps {
  language: SupportedLanguage;
  totalComplaints: number;
  onNavigateSubmit: () => void;
  onNavigateBoard: () => void;
  onNavigateReport: () => void;
}

export function AboutPage({
  language,
  totalComplaints,
  onNavigateSubmit,
  onNavigateBoard,
  onNavigateReport,
}: AboutPageProps) {
  const t = TRANSLATIONS[language].about;
  const wa = TRANSLATIONS[language].whatsapp;
  const whatsappHref = `https://wa.me/${WHATSAPP_E164_DIGITS}?text=${encodeURIComponent(wa.prefillText)}`;
  const pillarIcons = ['icon-ocean', 'icon-teal', 'icon-indigo'] as const;

  return (
    <section className="about-page" aria-labelledby="about-heading">
      <div className="about-hero about-hero-photographic">
        <img
          src="/images/community-rooftops.webp"
          alt=""
          aria-hidden="true"
          className="community-banner-bg"
          loading="eager"
        />
        <div className="about-hero-scrim" aria-hidden="true" />
        <div className="about-hero-inner">
          <span className="about-eyebrow">{t.eyebrow}</span>
          <h1 id="about-heading" className="about-hero-title">
            &ldquo;{t.heroTitle}&rdquo;
          </h1>
          <p className="about-hero-lead">{t.heroLead}</p>
          <div className="about-hero-actions">
            <button
              type="button"
              id="about-submit-cta"
              className="btn btn-coral"
              onClick={onNavigateSubmit}
            >
              {t.reportIssueCta}
            </button>
            <button
              type="button"
              id="about-report-cta"
              className="btn btn-hero-outline"
              onClick={onNavigateReport}
            >
              {t.generateSummaryCta}
            </button>
            <button
              type="button"
              id="about-board-cta"
              className="btn btn-hero-outline"
              onClick={onNavigateBoard}
            >
              {t.viewReportsCta(totalComplaints)}
            </button>
          </div>
        </div>
      </div>

      <div className="purpose-grid" aria-label="Our purpose: problem and solution">
        <article className="purpose-card purpose-problem">
          <div className="purpose-badge badge-coral">{t.problemBadge}</div>
          <h2>{t.problemTitle}</h2>
          <p>{t.problemBody}</p>
          <ul className="purpose-list">
            {t.problemList.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="purpose-card purpose-solution">
          <div className="purpose-badge badge-ocean">{t.solutionBadge}</div>
          <h2>{t.solutionTitle}</h2>
          <p>{t.solutionBody}</p>
          <ul className="purpose-list">
            {t.solutionList.map((item, idx) => (
              <li key={idx}>
                <strong>{item.strong}</strong> {item.text}
              </li>
            ))}
          </ul>
        </article>
      </div>

      <div className="pillars-grid" aria-label="Platform highlights">
        {t.pillars.map((pillar, idx) => (
          <div key={pillar.num} className="pillar-card">
            <span
              className={`pillar-icon ${pillarIcons[idx] ?? 'icon-ocean'}`}
              aria-hidden="true"
            >
              {pillar.num}
            </span>
            <h3>{pillar.title}</h3>
            <p>{pillar.body}</p>
          </div>
        ))}
      </div>

      <aside
        id="about-whatsapp-callout"
        className="whatsapp-report-card"
        aria-labelledby="about-whatsapp-title"
      >
        <div className="whatsapp-report-main">
          <div className="whatsapp-report-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
          </div>
          <div className="whatsapp-report-copy">
            <div className="whatsapp-report-top">
              <span className="whatsapp-temp-badge">{wa.badge}</span>
              <span className="whatsapp-phone-number">
                {WHATSAPP_DISPLAY_NUMBER}
              </span>
            </div>
            <h2 id="about-whatsapp-title">{wa.title}</h2>
            <p>{wa.body}</p>
          </div>
        </div>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-whatsapp"
        >
          {wa.ctaBtn}
        </a>
      </aside>

      <aside
        className="disclaimer-callout"
        aria-labelledby="about-disclaimer-heading"
      >
        <div className="disclaimer-callout-badge">{t.disclaimerBadge}</div>
        <h2 id="about-disclaimer-heading">{t.disclaimerTitle}</h2>
        <p>
          {t.disclaimerBodyPrefix}
          <strong>{t.disclaimerBodyStrong}</strong>
          {t.disclaimerBodySuffix}
        </p>
        <p className="disclaimer-sub">{t.disclaimerSub}</p>
      </aside>

      <aside className="water-safety-banner" role="note">
        <span className="water-safety-badge">
          {TRANSLATIONS[language].disclaimer.waterSafetyBadge}
        </span>
        <span>{TRANSLATIONS[language].disclaimer.waterSafetyText}</span>
      </aside>

      <section
        id="community-culture-section"
        className="culture-showcase-band"
        aria-labelledby="culture-story-heading"
      >
        <div className="azulejo-divider culture-band-divider" aria-hidden="true" />
        <div className="culture-story-section">
          <div className="culture-section-header">
            <div className="culture-header-badges">
              <span className="page-kicker culture-kicker">
                {t.cultureSection.eyebrow}
              </span>
              <span className="culture-separation-note">
                {t.cultureSection.separationNote}
              </span>
            </div>
            <h2 id="culture-story-heading">{t.cultureSection.title}</h2>
            <p>{t.cultureSection.lead}</p>
          </div>

          <div className="culture-mosaic-grid">
            {t.cultureSection.cards.map((card, idx) => {
              const frameVariants = [
                'frame-arch frame-tilt-left',
                'frame-offset',
                'frame-polaroid frame-tilt-right',
                'frame-arch',
                'frame-polaroid frame-tilt-left',
                'frame-offset frame-tilt-right',
              ];
              return (
                <figure
                  key={card.id}
                  className={`culture-card ${frameVariants[idx % frameVariants.length]}`}
                >
                  <div className="culture-card-media">
                    <img src={card.image} alt={card.alt} loading="lazy" />
                    <span className="culture-card-tag">{card.tag}</span>
                  </div>
                  <figcaption className="culture-card-body">
                    <h3>{card.title}</h3>
                    <p>{card.caption}</p>
                    {card.artistCredit && (
                      <div className="culture-artist-credit">
                        <span className="culture-artist-prefix">
                          {t.cultureSection.muralCreditPrefix}
                        </span>{' '}
                        <span className="culture-artist-handle">
                          {card.artistCredit}
                        </span>
                      </div>
                    )}
                  </figcaption>
                </figure>
              );
            })}
          </div>

          <div className="bairro-strip-wrap">
            <h3 className="bairro-strip-heading">
              {t.cultureSection.stripTitle}
            </h3>
            <div className="bairro-strip-grid">
              {t.cultureSection.stripCards.map((item, idx) => (
                <figure key={idx} className="bairro-strip-card">
                  <div className="bairro-strip-media">
                    <img src={item.image} alt={item.alt} loading="lazy" />
                  </div>
                  <figcaption>{item.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
