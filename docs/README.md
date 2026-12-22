# OndaClara — *"Sua voz, Sua comunidade."*

> **Independent Community Water Reporting & Advocacy Platform for Recanto dos Humildes**
>
> **Live App:** https://ondaclara-water.cloud.run  
> **Temporary WhatsApp Pilot Line:** `+1 (555) 650-2400`  
> **Repository:** https://github.com/ryannew02/voicebox-complaints

> **Important Disclaimers:**
> - **Independent Platform:** OndaClara is community-run and is **NOT** affiliated with, endorsed by, or sponsored by SABESP or any government agency. Publishing a report on OndaClara does not open an official utility ticket.
> - **Water Safety Warning:** Community reports are **not** laboratory water tests. A report of clear water—or the absence of water-quality complaints—does **not** mean tap water is safe to drink.

---

## 1. Project Name & Team

**Project Name:** **OndaClara** (*"Sua voz, Sua comunidade."*)  
**Team:** **Team Crocodilo Hous** *(UF & Brazil Hackathon Collaboration)*

| Team Member | Role & Contributions |
|---|---|
| **Ryan Juergens** (`@ryannew02`) | Full-Stack Engineering, Architecture, Cloud Deployment & WhatsApp Integration |
| **Zion Tomlin** | Presentation Organization & Flow, App Testing & Design Support, Rubric & Guidelines Alignment |
| **Ana Beatriz ("Bia")** | Initial App Design, Community Input & UX Design, Resident Interviews & Translation |
| **Lucas Diaz** | Community Input & UX Design, Background Research & Application, Resident Interviews & Translation |
| **Isabella Torres** | Quality Control & Testing |

---

## 2. The Community Problem in Recanto dos Humildes

### What Is Happening
In **Recanto dos Humildes** (São Paulo, Brazil) and neighboring hillside communities, residents regularly experience:
- Sudden **water outages** lasting hours or days
- **Low water pressure**, especially for homes higher up steep lanes
- **Discolored, cloudy, or foul-smelling tap water**

When residents report these issues through private utility channels, complaints vanish into closed queues with zero public visibility. Neighbors have no simple way to see whether a shutoff affects only one household or the entire street, and isolated individual complaints are easy for utilities and public officials to overlook.

### Who It Affects
- **Families and caregivers** who depend on rooftop water tanks (*caixas d'água*) and need early warning when neighborhood supply drops.
- **Elderly and low-literacy residents** who may struggle with text-heavy web portals, account logins, or complex utility forms.
- **Local schools, small businesses, and community leaders** who need clear, shared evidence when advocating for better infrastructure and sanitation.

---

## 3. What Our Solution Does

**OndaClara** turns everyday water problems into an open, accessible, and anonymous public record—and summarizes resident reports into formal civic documents that communities can share with SABESP, local officials, and neighbors.

### Main Working Feature (End-to-End)
**Zero-Login, Low-Literacy Water Reporting → Live Public Board → Shareable Community Report**

1. **Report in Seconds Without Logging In (`/`):** Any resident can open OndaClara in **English, Portuguese, or Spanish**, tap one or more of **4 large visual water cards** (*Water Outage*, *Low Water Pressure*, *Water Quality*, *Other Water Issue*), press the **speaker icon** to hear each category read aloud, optionally attach text and up to **4 photos or videos (10 MB total)**, and post anonymously.
2. **Track & Upvote on the Public Board (`/complaints`):** Submitted reports appear immediately on the public board, stay active for **30 days** before automatically expiring, and can be searched, filtered, and **upvoted** by signed-in residents (one vote per user) so urgent issues rise to the top via **Trending** and **Most Upvoted** sorting.
3. **Advocate Collectively (`/report`):** Signed-in users can generate a formal **Community Report** addressed to SABESP and public authorities, then copy it, print/save as PDF, download a `1080×1920` **Instagram Story card**, or share a live link with rich **WhatsApp / Instagram DM previews**.

### Additional Working Features
- **Anonymous WhatsApp Reporting (`+1 (555) 650-2400`):** Guided EN/PT/ES chat bot with interactive buttons and photo/video uploads; sender phone numbers are never saved or shown publicly.
- **Anonymous Voice-to-Report (Signed-In Optional):** Speak a water problem aloud and let AI pick the categories and draft editable details—**raw voice audio is never uploaded or stored**.
- **Water-Only Guardrail:** Automatically discards off-topic (non-water) submissions with a short, polite notice.
- **Separated Community & Culture Gallery (`/about`):** Keeps problem-reporting screens clean and distraction-free while celebrating Recanto dos Humildes photography and crediting local street muralists directly from their artwork (`@gravetos`, `Ectoplasma & Lari`, and `Joks`).

---

## 4. Step-by-Step Instructions to Open or Run OndaClara

### Option A — Open the Live App (Community Partners & Reviewers)
1. Open **https://ondaclara-water.cloud.run** on any phone or computer browser.
2. Switch languages anytime using the **EN / PT / ES** toggle in the top header.
3. Tap one or more water cards, optionally add details or a photo/video, and click **Submit Complaint** (no login needed).
4. Open **Public Complaints** to view active 30-day reports, filter, or sign in with Google to **Upvote**.
5. Open **Community Report** (sign in with Google) to generate and share a formal resident summary.
6. *(WhatsApp Pilot)* Message `hi`, `oi`, or `hola` to **`+1 (555) 650-2400`** from an allow-listed test phone number.

### Option B — Run Locally (Developers)

#### Prerequisites
- **Node.js 22+** (`node -v`)
- **npm** or **bun**
- **Google Cloud CLI (`gcloud`)** *(only required for Cloud Run deployment, Firestore rules release, or local Application Default Credentials)*

#### Local Setup Steps
1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/ryannew02/voicebox-complaints.git
   cd voicebox-complaints
   npm install
   # or: bun install
   ```
2. **Run the automated test suite and typecheck (works offline without GCP credentials):**
   ```bash
   npm test
   npm run typecheck
   ```
3. **Build the frontend:**
   ```bash
   npm run build
   ```
4. **Preview the frontend UI locally (without backend credentials):**
   ```bash
   npx vite preview --port 8080 --host 127.0.0.1
   ```
5. **Run the full stack locally (Express API + React SPA):**
   - Authenticate Google Cloud Application Default Credentials for the project in `.firebaserc` / `firebase-applet-config.json` (never commit credential files or `.env` files).
   - Start the production-like server on `http://127.0.0.1:8080`:
     ```bash
     npm run build
     npm start
     ```
   - Or run hot-reload development in two terminals:
     ```bash
     # Terminal 1: Express API on http://127.0.0.1:8080
     npm start

     # Terminal 2: Vite dev server (proxies /api/* to port 8080)
     npm run dev
     ```

#### Optional Environment Variables (Names Only — Never Commit Values)
| Variable | Purpose |
|---|---|
| `PORT` | HTTP port for `server.js` (default: `8080`) |
| `APP_CHECK_ENFORCED` | Set to `true` to require Firebase App Check tokens on `/api/*` |
| `VITE_RECAPTCHA_SITE_KEY` | Enables Firebase App Check in the browser bundle (set before `npm run build`) |
| `VITE_APPCHECK_PROVIDER` | App Check provider (`v3` or `enterprise`) |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp Cloud API phone number ID |
| `WHATSAPP_ACCESS_TOKEN` | Meta WhatsApp Cloud API access token (use a permanent System User token in production) |
| `WHATSAPP_APP_SECRET` | Meta App Secret for `X-Hub-Signature-256` webhook verification |
| `WHATSAPP_VERIFY_TOKEN` | Secret string for Meta `GET /webhooks/whatsapp` verification |

For deeper technical details, see [ONBOARDING.md](ONBOARDING.md), [TECH_PRESENTATION.md](TECH_PRESENTATION.md), and [WHATSAPP_SETUP.md](WHATSAPP_SETUP.md).

---

## 5. AI Tools, Libraries, APIs & Data Sources

### AI Tools Used During Development & Inside the App
- **Gemini Neon** *(mobile & web interfaces, with custom `AntiGravity_Prompt_Architect` skill)* — Structured feature planning, prompt architecture, and acceptance criteria design.
- **Claude Sonnet** — Brainstorming, product design review, and trade-off discussion.
- **Antigravity** *(coding agent + browser verifier & Firestore rules auditor subagents)* — Full-stack coding, `5/5` Firestore security rules auditing, `39` automated tests, desktop/mobile UI verification, image optimization, log debugging, and Cloud Run deployment.
- **Google Gemini API** *(in-app runtime, optional & signed-in)* — Decodes voice transcripts into editable form fields (audio never saved) and drafts formal Community Reports (with a deterministic server-side analytics fallback).

### Core Libraries & Frameworks
- **Frontend:** `react` (`^19.0.0`), `react-dom` (`^19.0.0`), `typescript` (`^5.7.3`), `vite` (`^6.1.1`), `firebase` (`^11.4.0`), custom responsive HTML5/CSS3.
- **Backend:** `node.js` (v22), `express` (`^4.21.2`), `firebase-admin` (`^14.7.0`), `multer` (`^2.5.0`), Node native test runner (`node --test`).

### Cloud Services & Browser APIs
- **Google Cloud Run** — Hosts the web app, REST APIs, SSR Open Graph renderer, and WhatsApp webhook.
- **Cloud Firestore Enterprise (`complaint-board-db`)** — Real-time public complaint reads, chunked photo/video storage, transactional upvotes, and native 30-day TTL expiration.
- **Firebase Authentication & App Check** — Google Sign-In, silent anonymous auth, and reCAPTCHA bot protection.
- **Meta WhatsApp Cloud API (`v21.0`)** — Signed webhook intake and interactive WhatsApp replies.
- **Browser APIs** — Web Speech API (`speechSynthesis` for read-aloud cards, `SpeechRecognition` for voice input), HTML5 Canvas (`1080×1920` Instagram Story PNG export), and Web Share API.

### Data Sources
- **Resident Water Reports:** Submitted directly by community members via the web form or WhatsApp (retained for 30 days; no personal IDs or phone numbers stored).
- **Community Photography & Murals:** Real neighborhood photographs from Recanto dos Humildes and local street murals (EXIF metadata stripped, converted to WebP in `public/images/`), crediting artists `@gravetos`, `Ectoplasma & Lari`, and `Joks`.
- **No External Utility Database:** OndaClara does not scrape or connect to SABESP's private ticketing system.

---

## 6. Project Status: What Works Now, What Is Pilot/Simulated & What Is Planned

### What Works Now (Live in Production)
- Zero-login web reporting with 4 low-literacy SVG pictogram cards + EN/PT/ES read-aloud audio
- Photo and video uploads (up to 4 files, 10 MB total) with server-side magic-byte validation, rate limiting, and honeypot protection
- Water-only scope filter that automatically discards off-topic submissions
- Automatic **30-day report expiration** (Firestore TTL + cleanup sweeps + read-query cutoffs)
- Live Public Complaints board with search, category/media filters, authenticated one-vote-per-user upvoting, and **Trending / Most Upvoted / Newest / Oldest** sorting
- Signed-in **Voice-to-Report** (audio never stored) and formal **Community Report** generation
- YouTube-style **Share Modal**, `1080×1920` **Instagram Story card** download/share, and server-side **Open Graph** link previews
- Separated **Community & Culture Gallery** on About Us with local mural artist credits
- `39/39` passing automated tests (`npm test`) and `5/5` audited `firestore.rules`

### What Is Pilot / Limited-Scope Today
- **WhatsApp Bot (`+1 (555) 650-2400`):** Fully working end-to-end (webhook, interactive menus, photo/video ingestion, anonymous publishing), currently running on **Meta's free test phone number**. Only phone numbers manually added to Meta's test allowlist can chat with it, and Meta's API Setup user tokens expire frequently until replaced with a permanent System User token.
- **Sample Community Reports:** Current board entries include hackathon test/demo reports alongside real flows.

### What Is Planned (Not Yet Built)
- Production **Brazilian WhatsApp Business phone number** open to any resident without allowlisting
- Privacy-preserving **street/zone outage map** showing neighborhood hotspots without revealing home addresses
- **Offline-first / PWA** queuing for areas with unstable mobile data
- Direct **community partner workflows** (e.g., scheduled monthly summary exports for neighborhood associations)

---

## 7. Known Limitations

1. **WhatsApp Test Number & Token Expiry:** Meta's test number (`+1 (555) 650-2400`) limits recipients to allow-listed test phones, and short-lived `USER` access tokens from Meta's API Setup expire within hours. Moving to a **Meta System User token** and a registered Brazilian number is required before public rollout.
2. **In-Memory Rate Limits & WhatsApp Sessions:** The current Cloud Run deployment runs with `--max=1` instance (Starter Tier). IP rate limits and 30-minute WhatsApp chat sessions live in server memory, so container restarts reset active WhatsApp conversations.
3. **Browser Support for Voice Input:** Speech-to-text (`SpeechRecognition`) works best in Chrome, Edge, and Safari; unsupported browsers fall back gracefully to manual reporting.
4. **No Automatic Utility Ticket Filing:** OndaClara creates a public record for collective advocacy; residents with urgent emergencies must still contact SABESP or municipal channels directly.
5. **Not a Water Quality Test:** Resident observations cannot verify drinking-water potability.

---

## 8. Suggested Next Steps for Continuing the Project

1. **Upgrade WhatsApp for Public Launch (Highest Priority):**
   - Generate a non-expiring **Meta System User token** (`whatsapp_business_messaging` + `whatsapp_business_management`) and update Cloud Run's `WHATSAPP_ACCESS_TOKEN`.
   - Connect a dedicated Brazilian WhatsApp Business number and update `WHATSAPP_DISPLAY_NUMBER` / `WHATSAPP_E164_DIGITS` in `src/i18n/translations.ts`.
2. **Persist WhatsApp Sessions & Rate Limits for Scaling:**
   - Before scaling Cloud Run beyond `--max=1`, move `sessions` and `rateStore` in `whatsappBot.js` (and IP rate limiters in `server.js`) to Firestore or Redis so state survives restarts and multi-instance routing.
3. **Add Privacy-Safe Neighborhood Mapping:**
   - Let residents optionally tag a general street or micro-zone in Recanto dos Humildes (never exact house numbers) to visualize recurring pressure drops and outages on a map.
4. **Co-Design with Recanto dos Humildes Community Leaders:**
   - Share monthly Community Reports with local neighborhood associations, verify whether additional local mural artists' `@` handles should be added or updated, and test the low-literacy audio cards directly with residents on low-end Android phones.
5. **Add Offline / Low-Bandwidth Support:**
   - Add a Progressive Web App (PWA) manifest and draft queueing so residents can capture photos during an outage even when mobile signal drops, then publish once reconnected.
