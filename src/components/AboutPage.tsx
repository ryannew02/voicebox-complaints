interface AboutPageProps {
  totalComplaints: number;
  onNavigateSubmit: () => void;
  onNavigateBoard: () => void;
}

export function AboutPage({
  totalComplaints,
  onNavigateSubmit,
  onNavigateBoard,
}: AboutPageProps) {
  return (
    <section className="about-page" aria-labelledby="about-heading">
      <div className="about-hero">
        <span className="about-eyebrow">About VoiceBox</span>
        <h1 id="about-heading" className="about-hero-title">
          Clear visibility for everyday utility issues — powered by residents,
          not institutions.
        </h1>
        <p className="about-hero-lead">
          VoiceBox is an independent public complaint ledger built so
          communities can document water, sanitation, and public utility
          disruptions openly, visually, and together.
        </p>
        <div className="about-hero-actions">
          <button
            type="button"
            id="about-submit-cta"
            className="btn btn-coral"
            onClick={onNavigateSubmit}
          >
            Report an Issue
          </button>
          <button
            type="button"
            id="about-board-cta"
            className="btn btn-hero-outline"
            onClick={onNavigateBoard}
          >
            View {totalComplaints}{' '}
            {totalComplaints === 1 ? 'Public Report' : 'Public Reports'}
          </button>
        </div>
      </div>

      <div className="purpose-grid" aria-label="Our purpose: problem and solution">
        <article className="purpose-card purpose-problem">
          <div className="purpose-badge badge-coral">The Problem</div>
          <h2>Utility disruptions disappear behind closed ticket queues</h2>
          <p>
            When residents face water shutoffs, burst pipes, discolored tap
            water, sewage overflows, or sudden billing spikes, complaints are
            usually submitted into private customer-service portals where they
            vanish from public view.
          </p>
          <ul className="purpose-list">
            <li>
              Neighbors have no easy way to see whether an outage or leak is an
              isolated home issue or affecting the entire block.
            </li>
            <li>
              Recurring street repairs, slow responses, and water-quality
              problems go undocumented across the community.
            </li>
            <li>
              Text-only forms make it difficult to show real conditions on the
              ground without photo or video proof.
            </li>
          </ul>
        </article>

        <article className="purpose-card purpose-solution">
          <div className="purpose-badge badge-ocean">Our Solution</div>
          <h2>An open, visual community ledger built for accountability</h2>
          <p>
            VoiceBox replaces opaque complaint channels with a fast, shared
            public record. Anyone can report multi-faceted issues in seconds and
            attach real photo or video evidence directly from their device.
          </p>
          <ul className="purpose-list">
            <li>
              <strong>Multi-category tagging:</strong> Select every issue that
              applies at once—such as a water outage paired with billing or
              street damage—without wrestling with rigid forms.
            </li>
            <li>
              <strong>Photo &amp; video evidence:</strong> Attach pictures and
              short videos so neighbors, journalists, and advocates can see the
              reality firsthand.
            </li>
            <li>
              <strong>Searchable public board:</strong> Filter live reports by
              category or keyword to spot neighborhood patterns and track
              ongoing disruptions.
            </li>
          </ul>
        </article>
      </div>

      <div className="pillars-grid" aria-label="Platform highlights">
        <div className="pillar-card">
          <span className="pillar-icon icon-ocean" aria-hidden="true">
            01
          </span>
          <h3>Fast Multiselect Reporting</h3>
          <p>
            Skip long headlines and pick one or more clear categories, then add
            only the extra details that matter.
          </p>
        </div>

        <div className="pillar-card">
          <span className="pillar-icon icon-teal" aria-hidden="true">
            02
          </span>
          <h3>Visual Proof Included</h3>
          <p>
            Upload photos and videos directly alongside your report so leaks,
            murky water, and unfinished repairs speak for themselves.
          </p>
        </div>

        <div className="pillar-card">
          <span className="pillar-icon icon-indigo" aria-hidden="true">
            03
          </span>
          <h3>Privacy-First Control</h3>
          <p>
            Post anonymously on the public board or use a display name—while
            keeping full control to remove your own posts anytime.
          </p>
        </div>
      </div>

      <aside
        className="disclaimer-callout"
        aria-labelledby="about-disclaimer-heading"
      >
        <div className="disclaimer-callout-badge">Independence Notice</div>
        <h2 id="about-disclaimer-heading">
          Not sponsored by SABESP or any government agency
        </h2>
        <p>
          VoiceBox is an independent community-driven platform. It is{' '}
          <strong>
            not affiliated with, endorsed by, operated by, or sponsored by SABESP
          </strong>{' '}
          (Companhia de Saneamento Básico do Estado de São Paulo) or any
          municipal, state, or federal government agency.
        </p>
        <p className="disclaimer-sub">
          Reports published on VoiceBox create a public community record and do
          not automatically generate an official utility service ticket. For
          urgent water main breaks, public health hazards, or emergencies,
          please also contact official utility and municipal emergency channels
          directly.
        </p>
      </aside>
    </section>
  );
}
