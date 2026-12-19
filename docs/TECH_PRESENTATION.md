# OndaClara — Technical Architecture & Engineering Deep-Dive

> **Format:** 10-Slide Technical Presentation Outline (with Speaker Notes)  
> **App:** OndaClara (*"Sua voz, Sua comunidade."*) — Independent Community Water Transparency & Civic Reporting Platform

---

## Slide 1: Problem & Product Vision

- **The Problem:**
  - Water outages, low pressure, burst pipes, discolored tap water, sewage overflows, and billing disputes are normally filed into closed utility ticket portals.
  - Residents have no visibility into neighborhood-wide patterns, no easy way to attach visual evidence publicly, and little collective leverage.
- **The Solution — OndaClara:**
  - **Zero-login public water ledger** focused strictly on 8 water & sanitation categories (no non-water noise).
  - **Frictionless multimodal intake:** Multiselect water categories, optional details, photo/video proof (up to 4 files / 10 MB), and **anonymous voice-to-form dictation** where raw audio is never saved.
  - **Multilingual accessibility:** Full **English, Portuguese (`pt-BR`), and Spanish** UI and report generation.
  - **AI Civic Reporting:** Synthesizes community complaints into a formal, print/copy-ready resident report for SABESP and public water authorities.
  - **Clear independence:** Persistent non-affiliation disclaimer separating OndaClara from SABESP and government agencies.

> **Speaker Notes:**  
> Open with the resident friction problem: if filing a water report requires creating an account or typing a long essay on a phone during a water outage, residents drop off. OndaClara was engineered around three pillars: zero-login accessibility, strict resident anonymity, and turning fragmented complaints into structured civic evidence.

---

## Slide 2: System Architecture & Data Flow

- **Hosting Model:** Single-service **Google Cloud Run** deployment (`nodejs22` runtime, `--no-build`, `--max=1` on GCP Starter Tier) serving both the compiled Vite SPA (`dist/`) and Express REST API (`/api/*`).
- **Asymmetric Read / Write Pattern (CQRS-Lite):**
  - **Reads:** Direct browser-to-Firestore `onSnapshot` listeners with hard `request.query.limit` bounds in `firestore.rules`.
  - **Writes:** 100% of direct client writes are denied in `firestore.rules`; every mutation routes through `server.js` using `firebase-admin`.
- **Privacy Partitioning:** Public board data (`/complaints`, `/complaints/{id}/mediaChunks`) is strictly separated from server-only ownership records (`/complaintOwners`).

```mermaid
flowchart TB
  User["Resident Browser (EN / PT / ES)"]

  subgraph Client["React 19 SPA (Vite 6)"]
    Speech["Web Speech API (Local Transcription Only)"]
    Canvas["Canvas Image Optimizer + XHR Progress"]
    ReadSDK["Firebase Web SDK (Read-Only onSnapshot + Silent Anon Auth + App Check)"]
  end

  subgraph CloudRun["Cloud Run: Express 4 Monolith (server.js)"]
    Guard["CSP + Security Headers + App Check Middleware"]
    Val["serverSecurity.js (Allowlists, Exploit Filter, Magic Bytes)"]
    RL["Atomic Sliding-Window IP Limiters + Honeypot"]
    AI["voiceDecoder.js & reportSynthesizer.js (Built-In NLP/Analytics + Optional Gemini 2.5 Flash)"]
    AdminSDK["Firebase Admin SDK (ADC)"]
  end

  subgraph Firestore["Cloud Firestore Enterprise (complaint-board-db)"]
    Pub["/complaints & /mediaChunks (Bounded Public Read, Client Write Denied)"]
    Priv["/complaintOwners (Client Read & Write Denied)"]
  end

  User --> Speech --> Client
  User --> Canvas --> Guard
  Client --> ReadSDK -->|"Bounded Real-Time Read"| Pub
  Guard --> Val --> RL --> AdminSDK
  RL --> AI
  AdminSDK -->|"Atomic Batch Write / Delete"| Pub
  AdminSDK -->|"ownerId + SHA-256 deleteCodeHash"| Priv
```

> **Speaker Notes:**  
> Walk left-to-right across the diagram. Highlight *why* we chose an asymmetric read/write split instead of pure client-side Firestore or pure REST polling: residents still get instant real-time board updates via `onSnapshot`, while our Express gatekeeper enforces IP rate limiting, magic-byte file checks, honeypot trapping, and private ownership isolation that Firestore security rules alone cannot perform.

---

## Slide 3: Tech Stack & Rationale

| Layer | Technology & Version (`package.json`) | Engineering Rationale |
| :--- | :--- | :--- |
| **Frontend UI** | `react` `^19.0.0`, `react-dom` `^19.0.0`, `typescript` `^5.7.3` | Strict TypeScript (`strict: true`, `noUnusedLocals`) catches contract drift across multilingual UI and API payloads. |
| **Build Tool** | `vite` `^6.1.1`, `@vitejs/plugin-react` `^4.3.4` | Fast ESM bundling (`dist/`) with dev proxy (`/api` → `127.0.0.1:8080`) and zero heavy framework overhead. |
| **Backend Server** | `express` `^4.21.2`, `multer` `^2.5.0`, Node.js `22` ESM | Lightweight single-process API + static SPA host; `multer.memoryStorage()` parses binary multipart uploads without touching ephemeral container disk. |
| **Database & Rules** | Cloud Firestore Enterprise (`firebase` `^11.4.0`, `firebase-admin` `^14.7.0`) | Real-time `onSnapshot` subscriptions for the public board, named DB isolation (`complaint-board-db`), and declarative read-only client rules. |
| **Voice Input** | Browser Web Speech API (`SpeechRecognition`) | Free, zero-latency `en-US` / `pt-BR` / `es-ES` dictation with zero server audio ingestion—enforcing privacy by architecture. |
| **AI Synthesis** | Hybrid Built-In NLP/Civic Engine + optional **Gemini 2.5 Flash** REST API | Guarantees 100% uptime on Starter Tier with zero API-key dependency while upgrading seamlessly to LLM synthesis when `GEMINI_API_KEY` is configured. |
| **Styling & Routing** | Custom CSS3 (`src/index.css`) + History API (`pushState`/`popstate`) | Zero extra runtime dependencies; CSS custom properties power per-category color tones and `@media print` PDF export. |

> **Speaker Notes:**  
> Emphasize deliberate minimalism. Every dependency solves a concrete problem—no Redux, no React Router, no heavy CSS framework, and no separate worker infrastructure. That keeps cold starts fast on Cloud Run (`--max=1`) and makes the entire repo easy for a single engineer to audit.

---

## Slide 4: Zero-Login Security & Privacy Architecture

- **The Core Tension:** How do you let residents post with **zero sign-in**, allow them to **delete their own posts from any device**, and still prevent **cross-post tracking** and **spam floods**?
- **Privacy Isolation (`/complaintOwners`):**
  - Public `/complaints/{id}` and `/mediaChunks/{chunkId}` strip `ownerId` entirely—anonymous posts cannot be correlated by inspecting Firestore reads.
  - Server-only `/complaintOwners/{id}` stores `{ ownerId, deleteCodeHash, createdAt }` and is blocked by `allow read, write: if false` in `firestore.rules`.
- **Dual-Mode Deletion:**
  1. **Same Browser:** Silent Firebase Anonymous Auth (`signInAnonymously()`) + `GET /api/my-complaints` enables one-click **Delete** without any login screen.
  2. **Any Device:** Cryptographically random 12-char one-time code (`OC-XXXX-XXXX-XXXX`, unambiguous Crockford-style alphabet) shown once; server stores only its **SHA-256 hash** and verifies via `crypto.timingSafeEqual`.
- **Graceful Degradation:** If Firebase Anonymous Auth isn't enabled in Console yet, `getOptionalAnonymousIdToken()` falls back cleanly to code-backed ownership so residents are never blocked.

> **Speaker Notes:**  
> This is one of the strongest architectural talking points. Most complaint apps either force OAuth login (killing adoption and trust) or leak `uid` on public documents (breaking anonymity). Splitting ownership into a client-denied collection paired with a one-time SHA-256 deletion code gives residents both convenience and cryptographic cross-device control.

---

## Slide 5: Defense-in-Depth Abuse & Exploit Hardening

- **Atomic Sliding-Window IP Rate Limiting (`server.js`):**
  - Uses Express `app.set('trust proxy', 1)` (`req.ip`) rather than manually parsing the spoofable leftmost `X-Forwarded-For` entry.
  - **Atomic `consume()` / `release()`:** Reserves the rate-limit slot *before* async Firestore writes to eliminate concurrent burst bypasses, releasing only on 500 rollbacks.
  - Tuned per endpoint: `POST /api/complaints` (5/hr), `DELETE` failed codes (15/15m), `POST /api/reports/summary` (15/hr), `POST /api/voice/decode` (25/hr).
- **Invisible Bot Defense:**
  - Off-screen `website` honeypot returns a plausible fake `201` + fake code without touching Firestore.
  - Firebase App Check (`ReCaptchaV3Provider` / `ReCaptchaEnterpriseProvider`) verifies `X-Firebase-AppCheck` tokens (`APP_CHECK_ENFORCED=true` for strict mode).
- **Input Sanitization & Exploit Filtering (`serverSecurity.js`):**
  - Strict allowlists for water categories, languages, timeframes, and document IDs (`^[a-zA-Z0-9_-]{1,128}$` preventing path traversal).
  - Unicode NFC normalization, null-byte & BiDi-override stripping, email-in-display-name blocking, and targeted XSS / SQLi / NoSQL / prototype-pollution pattern rejection.
- **Hardened HTTP & Firestore Boundaries:**
  - Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Permissions-Policy: microphone=(self)`.
  - `firestore.rules` audited independently (**5/5 score**) with bounded `request.query.limit` rules (`<= 100` / `<= 50`) to prevent read-quota DoS.

> **Speaker Notes:**  
> Call out the subtle concurrency & proxy bugs we explicitly designed against: trusting the leftmost `X-Forwarded-For` header would let bots spoof IPs on Cloud Run, and incrementing rate limits *after* `await batch.commit()` would allow parallel bursts to bypass the 5/hr limit. Using `trust proxy = 1` + atomic pre-write reservation closes both gaps.

---

## Slide 6: Starter-Tier Media Pipeline (Compression, Magic Bytes & Chunking)

- **Why Chunked Firestore Storage?**
  - Cloud Run's local filesystem is ephemeral, and GCP Starter Tier doesn't pre-enable Cloud Storage buckets without billing upgrades.
  - Storing media metadata on `/complaints/{id}` and binary payloads in `/complaints/{id}/mediaChunks/{mediaId}_{index}` keeps media persistent, Starter-Tier native, and strictly bounded.
- **Client-Side Optimization (`src/utils/mediaUpload.ts`):**
  - Phone photos (up to 15 MB raw) are adaptively downscaled on an HTML `<canvas>` (`1440px → 1100px → 840px` JPEG, preserving small animated GIFs ≤ 2 MB).
  - Sent as raw binary `multipart/form-data` via `XMLHttpRequest` for real upload progress `%` without 33% base64 network bloat.
- **Server-Side Integrity (`serverSecurity.js` & `server.js`):**
  - Enforces max **4 files** and **10 MB total raw bytes** per post.
  - Verifies **binary magic-byte headers** (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `GIF87a/89a`, `RIFF…WEBP`, `ftyp` MP4/MOV, `1A 45 DF A3` WebM) to block renamed executables or HTML files.
  - Writes `500,000`-char base64 chunks in 5-doc Firestore batches with automatic rollback cleanup on failure.
- **Lazy Client Assembly (`ComplaintMediaGallery.tsx`):**
  - Main feed stays tiny (metadata only); cards hydrate chunks lazily into `Blob` Object URLs (revoked on unmount to prevent memory leaks) with an accessible Escape-closable lightbox modal.

> **Speaker Notes:**  
> Emphasize how each stage protects performance and security: canvas compression shrinks a 10 MB phone photo down to ~200 KB before it ever leaves the browser, multipart transfer saves bandwidth, magic-byte inspection defeats MIME spoofing, and lazy subcollection hydration keeps initial board load fast even as media grows.

---

## Slide 7: Anonymous Voice-to-Complaint Decoding

- **Anonymity by Design:**
  - Many residents hesitate to attach voice recordings because voices are personally identifiable.
  - `VoiceComplaintRecorder.tsx` uses browser `SpeechRecognition` (`en-US`, `pt-BR`, `es-ES`) to stream live text—**audio is never recorded into a file, never uploaded, and never persisted**.
- **Accent-Safe Multilingual Classification (`voiceDecoder.js`):**
  - JavaScript RegExp `\b` word boundaries fail on non-ASCII accented characters (`á`, `ã`, `ó`, `ç`) in Portuguese and Spanish.
  - Solution: fold diacritics via `NFD` normalization (`normalize('NFD').replace(/[\u0300-\u036f]/g, '')`) for category matching while preserving original accented text in the form summary.
- **Automatic PII Redaction & Prompt-Injection Isolation:**
  - Automatically redacts accidentally spoken emails and phone numbers before populating the form.
  - When `GEMINI_API_KEY` is configured, wraps transcripts as JSON-serialized untrusted data under strict `systemInstruction` guardrails, with automatic fallback to deterministic NLP on timeout (9s `AbortController`) or error.

> **Speaker Notes:**  
> Share the real engineering gotcha we caught via testing: `\b[aá]gua` silently fails on `"água barrenta"` in JS because `\b` only considers ASCII characters as word characters. Stripping diacritics with `NFD` solely for classification solved Portuguese and Spanish accuracy cleanly without corrupting displayed text.

---

## Slide 8: Hybrid AI Civic Report Synthesizer & i18n

- **Purpose:** Turn scattered resident reports into a structured, formal advocacy document addressed to **SABESP & municipal/state water authorities** (*"Sua voz, Sua comunidade."*).
- **Server-Side Aggregation (`POST /api/reports/summary` → `reportSynthesizer.js`):**
  - Queries up to 200 complaints across selectable windows (`all`, `30d`, `7d`), computes exact category counts/percentages, visual evidence totals, and date ranges.
  - **2-Minute TTL Server Cache** keyed by `language:timeframe:count:latestId` (capped at 30 entries and explicitly cleared on complaint create/delete) prevents redundant LLM calls and Firestore reads.
  - **Hybrid Engine:** Uses **Gemini 2.5 Flash** (`responseMimeType: 'application/json'`, 12s timeout, strict output validation, prompt-injection isolation) when `GEMINI_API_KEY` is present, and seamlessly falls back to OndaClara's built-in trilingual Civic Synthesis Engine so the feature works reliably with zero external dependencies.
- **Export & Multilingual UX:**
  - Generates both structured JSON (rendered with metric cards and color-coded breakdown bars) and a formatted `plainTextReport` for one-click **Copy Formal Report**, plus a dedicated `@media print` stylesheet for clean PDF export.
  - Single strongly-typed `TranslationBundle` (`src/i18n/translations.ts`) keeps English, Portuguese, and Spanish 100% in sync at compile time.

> **Speaker Notes:**  
> Highlight two pragmatic patterns: (1) compile-time i18n completeness—if someone adds a new UI string in English and forgets Portuguese or Spanish, `tsc --noEmit` fails the build immediately; (2) graceful AI degradation—the report tab never shows a broken error screen even without an LLM API key or if an upstream LLM call times out.

---

## Slide 9: APIs & External Integrations

### Internal Express API (`server.js`)

| Endpoint | Method | Auth / Guards | Rate Limit | Responsibility |
| :--- | :--- | :--- | :--- | :--- |
| `/healthz` | `GET` | Public | None | Cloud Run health & App Check mode status |
| `/api/complaints` | `POST` | Optional Anon Bearer + App Check + Honeypot | 5 / hr / IP (atomic) | Validate payload + magic bytes, write public doc + `mediaChunks` + private `complaintOwners`, return one-time code |
| `/api/my-complaints` | `GET` | Required Anon Bearer + App Check | — | Return complaint IDs owned by caller's silent anonymous session |
| `/api/complaints/:id` | `DELETE` | Anon Bearer UID **or** SHA-256 delete code + App Check | 15 failed codes / 15m / IP | Verify ownership or deletion code, batch-delete chunks, complaint, and owner record |
| `/api/voice/decode` | `POST` | App Check | 25 / hr / IP | Decode plain-text voice transcript into water categories + redacted details |
| `/api/reports/summary` | `POST` | App Check | 15 / hr / IP (+ 2m cache) | Synthesize formal EN/PT/ES water report for SABESP / government |

### External Services & Platform Integrations

| Service | Integration Point | Role |
| :--- | :--- | :--- |
| **Cloud Firestore Enterprise** | `src/complaintsService.ts` (read), `server.js` (write) | Named database `complaint-board-db` for real-time public feed, chunked media, and private ownership |
| **Firebase Authentication** | `src/firebase.ts`, `server.js` | Silent Anonymous Auth (`signInAnonymously`) for same-browser post management |
| **Firebase App Check** | `src/firebase.ts`, `server.js` | Bot protection via reCAPTCHA v3 (Starter Tier compatible) or Enterprise |
| **Gemini 2.5 Flash API** | `voiceDecoder.js`, `reportSynthesizer.js` | Optional LLM upgrade for voice decoding and civic report prose |
| **Google Cloud Run** | `server.js`, `package.json` | Serverless container hosting (`nodejs22`, `--no-build`, `us-east1`) |

> **Speaker Notes:**  
> Point out how cleanly the API surface maps to security boundaries: every mutating or compute-heavy operation sits behind App Check + rate limiting on Express, while read-heavy public browsing offloads directly to Firestore's real-time infrastructure.

---

## Slide 10: Trade-Offs & Future Roadmap

### Current Engineering Trade-Offs (Honest Audit)
1. **In-Memory Rate Limiters & Cache vs. Horizontal Scaling:** Works reliably on Starter Tier (`--max=1`), but scaling beyond 1 Cloud Run instance requires moving state to Redis/Memorystore or Firestore TTL counters.
2. **Firestore Chunked Media vs. Cloud Storage:** Eliminates Starter-Tier GCS dependencies, but large videos consume multiple Firestore document reads/writes and cannot stream via HTTP byte-range requests.
3. **Browser Web Speech API Coverage:** Zero-cost and privacy-preserving, but unavailable on desktop Firefox (gracefully degrades to manual entry).
4. **Monolithic Client Bundle & CSS:** Vite currently outputs a single ~779 KB JS bundle (~206 KB gzipped) and a ~2,505-line stylesheet; route-level code splitting isn't configured yet.
5. **Pre-Launch Hardening Items:** Remove the temporary dev override delete code fallback in `serverSecurity.js` (move to Cloud Secret Manager), toggle Firebase Anonymous Auth ON in Console, and activate `VITE_RECAPTCHA_SITE_KEY` + `APP_CHECK_ENFORCED=true`.

### Recommended Roadmap
- **Phase 1 — Production Launch Hardening:** Enable Anonymous Auth & App Check reCAPTCHA v3, remove hardcoded dev override fallback, and add a `vitest` / Node test runner + ESLint script to `package.json` with GitHub Actions CI.
- **Phase 2 — Performance & Geospatial Insight:** Lazy-load `/report` and `/about` routes (`React.lazy` + Vite `manualChunks`), and add optional neighborhood/area tagging (approximate only, never exact addresses) to power water-outage hotspot summaries.
- **Phase 3 — Scale-Out Architecture (Post-Starter Tier Upgrade):** Migrate video/photo blobs to Cloud Storage with signed URLs, move rate-limiting/caching to Redis, store `GEMINI_API_KEY` & moderation secrets in Cloud Secret Manager, and enable multi-instance Cloud Run autoscaling.

> **Speaker Notes:**  
> Close like a Staff Engineer: acknowledge every conscious shortcut we made to ship cleanly on GCP's free Starter Tier, and show that the codebase is already cleanly modularized (`serverSecurity.js`, `voiceDecoder.js`, `reportSynthesizer.js`, `complaintsService.ts`) so each Phase 1–3 upgrade is a localized swap rather than a rewrite.
