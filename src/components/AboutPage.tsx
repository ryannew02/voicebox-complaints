import { TRANSLATIONS } from '../i18n/translations';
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
        <div className="about-hero-grid">
          <div className="about-hero-copy">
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

          <figure className="about-hero-postcard">
            <span className="postcard-tape" aria-hidden="true" />
            <img
              src="/images/mural-community-care.webp"
              alt={t.heroArtAlt}
              loading="eager"
            />
            <figcaption>{t.heroArtCaption}</figcaption>
          </figure>
        </div>
      </div>

      <section
        className="culture-story-section"
        aria-labelledby="culture-story-heading"
      >
        <div className="culture-section-header">
          <span className="page-kicker culture-kicker">
            {t.cultureSection.eyebrow}
          </span>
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
                </figcaption>
              </figure>
            );
          })}
        </div>

        <div className="bairro-strip-wrap">
          <h3 className="bairro-strip-heading">{t.cultureSection.stripTitle}</h3>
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
      </section>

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
    </section>
  );
}
