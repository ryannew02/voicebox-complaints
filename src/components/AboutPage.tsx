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
      <div className="about-hero">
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
