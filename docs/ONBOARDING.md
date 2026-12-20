# OndaClara — Developer Onboarding Guide

> **Tagline / Motto:** *"Sua voz, Sua comunidade."*  
> **Scope:** Independent community water & sanitation complaint ledger with zero-login reporting, photo/video evidence, anonymous voice-to-form decoding, multilingual UI (`EN` / `PT` / `ES`), and AI-synthesized civic reports for SABESP and public water authorities.

---

## 1. The 2-Minute Mental Model

OndaClara is a **single-repo React + Express monolith** backed by **Cloud Firestore Enterprise** (named database `complaint-board-db`) and deployed as a single container/source service on **Google Cloud Run**.

The key architectural idea is an **asymmetric read/write split**:
- **Public Reads (Fast & Real-Time):** The React SPA reads active `/complaints` (created within the last 30 days) and `/complaints/{id}/mediaChunks` directly from Firestore using `onSnapshot` listeners. `firestore.rules` allows bounded public reads (`limit <= 100` for complaints, `limit <= 50` for media chunks) and denies **all** direct client writes.
- **All Writes & Protected Operations (Server-Mediated):** Creating complaints, uploading/chunking media, decoding voice transcripts, generating community reports, and purging expired >30-day complaints all flow through `server.js` using the **Firebase Admin SDK**.
- **Upvotes (Google sign-in required):** `POST /api/complaints/:id/upvote` toggles a vote inside a Firestore transaction; the voter's uid is the doc ID of the server-only `complaints/{id}/upvotes/{uid}` subcollection (one vote per user per report), and only the public `upvoteCount` tally is readable. The board defaults to **Trending** (upvotes decayed by age) with a **Most upvoted** option, and the Community Report lists higher-upvoted concerns first.
- **Privacy & 30-Day Retention Lifecycle:** Public complaint documents never store `ownerId` or user identifiers. Every report and media chunk receives an `expiresAt` timestamp (`createdAt + 30 days`) backed by native Firestore TTL policies, automated server cleanup sweeps (`purgeExpiredComplaints`), and 30-day read-query cutoffs.

### High-Level Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser SPA (React 19 + Vite)"]
    UI["Pages: Submit / Board / Community Report / About"]
    Voice["Web Speech API (Audio stays local)"]
    FBClient["Firebase Web SDK (Firestore Read + Google Sign-In + App Check)"]
  end

  subgraph Server["Express Server (server.js on Cloud Run)"]
    Sec["serverSecurity.js & categoryClassifier.js (4-Category Scope, Magic Bytes, Exploit Filter)"]
    Rate["Sliding-Window IP Rate Limiters + Honeypot"]
    VDec["voiceDecoder.js (EN/PT/ES NLP + User-Token AI)"]
    Rep["reportSynthesizer.js (Civic Synthesis + User-Token AI)"]
    TTLJob["purgeExpiredComplaints (30-Day Cleanup)"]
    Admin["Firebase Admin SDK (Auth, App Check, Firestore)"]
  end

  subgraph GCP["Google Cloud / Firebase"]
    PubFS[("Firestore: /complaints & /mediaChunks (30-Day TTL)")]
  end

  UI -->|"onSnapshot (30-Day Cutoff, Bounded)"| FBClient
  FBClient -->|"Public Reads"| PubFS
  Voice -->|"Plain-Text Transcript Only"| UI
  UI -->|"REST + Multipart (/api/*)"| Sec
  Sec --> Rate --> Admin
  Rate --> VDec
  Rate --> Rep
  Admin -->|"Atomic Write (createdAt + expiresAt)"| PubFS
  TTLJob -->|"Purge > 30 Days"| PubFS
```

---

## 2. Quickstart Setup (< 15 Minutes)

### Prerequisites
- **Node.js:** `22.x` LTS (matches Cloud Run `nodejs22` runtime and `@types/node@^22.13.4`)
- **Package Manager:** `bun` (lockfile is `bun.lock`) or `npm`
- **Google Cloud CLI (`gcloud`):** Required only for deploying to Cloud Run or releasing `firestore.rules`, or for local Application Default Credentials (ADC) so `firebase-admin` can talk to Firestore

### Step-by-Step Local Run

1. **Install dependencies:**
   ```bash
   bun install
   # or: npm install
   ```

2. **Authenticate local ADC** (needed so `server.js` / `firebase-admin` can read/write Firestore `complaint-board-db`):
   - Make sure your local environment has valid GCP credentials for the project listed in `.firebaserc` / `firebase-applet-config.json` (e.g., via `GOOGLE_APPLICATION_CREDENTIALS` or local `gcloud` ADC).

3. **Run the backend + frontend locally:**
   - **Option A — Production-like single server (easiest):**
     ```bash
     bun run build
     bun run start
     # Serves SPA + /api/* at http://127.0.0.1:8080
     ```
   - **Option B — Hot-reload development (two terminals):**
     ```bash
     # Terminal 1: Express API on 127.0.0.1:8080
     bun run start

     # Terminal 2: Vite dev server (proxies /api/* -> http://127.0.0.1:8080)
     bun run dev
     ```

### Environment Variables

All environment variables are **optional** for basic local startup, though several unlock production security or AI features:

| Variable | Scope | Purpose | Example / Where to Get It |
| :--- | :--- | :--- | :--- |
| `PORT` | Server (`server.js`) | HTTP port Express binds to (defaults to `8080`). | `8080` (injected automatically by Cloud Run) |
| `K_SERVICE` | Server (`server.js`) | Auto-set by Cloud Run; switches bind host from `127.0.0.1` to `0.0.0.0`. | Set automatically by Cloud Run |
| `APP_CHECK_ENFORCED` | Server (`server.js`) | Set to `'true'` to reject `/api/*` requests missing a valid `X-Firebase-AppCheck` header. | `true` (enable once App Check is registered) |
| `VITE_RECAPTCHA_SITE_KEY` | Frontend build (`src/firebase.ts`) | Initializes Firebase App Check in the browser bundle. Must be set **before** `vite build`. | Firebase Console → App Check → Web App |
| `VITE_APPCHECK_PROVIDER` | Frontend build (`src/firebase.ts`) | Selects App Check provider: `'v3'` (default) or `'enterprise'`. | `v3` or `enterprise` |

> **Note:** Client Firebase config (`projectId`, `firestoreDatabaseId`, etc.) is loaded from `firebase-applet-config.json`. Never commit `.env` files—both `.gitignore` and `.gcloudignore` exclude `.env*`.

---

## 3. Codebase Cheat Sheet ("Where do I find...?")

| Task | Exact Path(s) |
| :--- | :--- |
| **App shell, routes (`/`, `/complaints`, `/report`, `/about`), language state** | `src/App.tsx`, `src/main.tsx`, `index.html` |
| **4 water-only categories, 30-day retention constants & types** | `src/types.ts` (client), `categoryClassifier.js` & `serverSecurity.js` (server), `firebase-blueprint.json` |
| **EN / PT / ES UI translations & motto** | `src/i18n/translations.ts` |
| **Submit complaint form, infographic cards & 30-day retention confirmation** | `src/components/SubmitComplaintPage.tsx`, `src/components/WaterCategoryCard.tsx` |
| **Voice recorder (Web Speech API, Google Sign-In gated)** | `src/components/VoiceComplaintRecorder.tsx` |
| **Public complaints board, multiselect filters, upvote button & 30-day expiry badges** | `src/components/ComplaintsBoardPage.tsx` |
| **WhatsApp intake bot & webhook (`/webhooks/whatsapp`)** | `whatsappBot.js`, `server.js`, [docs/WHATSAPP_SETUP.md](WHATSAPP_SETUP.md) |
| **Upvote API (`POST /api/complaints/:id/upvote`, `POST /api/upvotes/lookup`) & traction sorting (Trending / Most upvoted)** | `server.js`, `tractionRanking.js`, `src/complaintsService.ts` |
| **Lazy photo/video chunk assembly & lightbox modal** | `src/components/ComplaintMediaGallery.tsx` |
| **Community Report page (Google Sign-In gated, Copy & Print/PDF)** | `src/components/CommunityReportPage.tsx` |
| **About Us page (Problem, Solution, SABESP & water safety disclaimers)** | `src/components/AboutPage.tsx` |
| **Client-side image compression & Blob utilities** | `src/utils/mediaUpload.ts` |
| **Firestore 30-day listeners & `/api/*` client calls** | `src/complaintsService.ts` |
| **Firebase Web SDK init, Google Sign-In & App Check** | `src/firebase.ts` |
| **Global design tokens, blue/accent theme & print styles** | `src/index.css` |
| **Express API endpoints, 30-day purge job, rate limiters & Admin SDK** | `server.js` |
| **Allowlist-first 4-category scope filter & 30-day retention checks** | `categoryClassifier.js`, `serverSecurity.js` |
| **Multilingual voice-to-categories decoder** | `voiceDecoder.js` |
| **Community report generator for SABESP & gov** | `reportSynthesizer.js` |
| **Firestore Security Rules** | `firestore.rules` |
| **Automated unit & HTTP integration tests** | `tests/reportPipeline.test.js` |

---

## 4. Core Flows Walkthrough

### Flow 1: Zero-Login Complaint Submission & 30-Day Lifecycle
1. **Client (`SubmitComplaintPage.tsx` → `mediaUpload.ts`):** User selects 1–4 infographic water category cards, adds optional details, and optionally attaches up to 4 photos/videos (images are resized/compressed via `<canvas>` to JPEG; total media capped at 10 MB).
2. **Client (`complaintsService.ts`):** `createComplaint()` packs categories, details, language, and binary media into `FormData` (with the invisible `website` honeypot), and streams `POST /api/complaints` via `XMLHttpRequest` for live `%` upload progress.
3. **Server (`server.js` → `serverSecurity.js` → `categoryClassifier.js`):**
   - Silently returns a fake `201` if the `website` honeypot is populated.
   - Pre-checks IP rate limit (`5/hr`), validates fields against the 4 water categories and allowlist-first water relevance (discarding out-of-scope submissions with HTTP `422`), checks XSS/SQLi/NoSQL patterns, inspects binary **magic bytes** of uploaded files, and atomically reserves a rate-limit slot.
   - Writes `/complaints/{id}` (no `ownerId`) with `createdAt` and `expiresAt` (`createdAt + 30 days`), followed by batched 500 KB base64 chunks in `/complaints/{id}/mediaChunks/{mediaId}_{index}` (also stamped with `expiresAt`). Invalidates `reportCache` and triggers a throttled background purge sweep.
4. **UI Feedback & Automatic Expiration:** Returns `{ id, expiresAt, retentionDays: 30 }`; the form displays the 30-day active retention notice while the `/complaints` `onSnapshot` listener (`where('createdAt', '>=', now - 30d)`) renders active reports. Reports expire automatically after 30 days via read-query filtering, `purgeExpiredComplaints`, and native Firestore TTL on `expiresAt`.

### Flow 2: Voice-to-Form Autofill (Google Sign-In Gated)
1. **Client (`VoiceComplaintRecorder.tsx`):** Prompts Google Sign-In when signed out. Once signed in, uses browser `SpeechRecognition` (`en-US`, `pt-BR`, `es-ES`) to transcribe speech live—**no audio blob is ever created or uploaded**.
2. **Server (`POST /api/voice/decode` → `voiceDecoder.js`):** Verifies Google Firebase ID token (`requireSignedInUserMiddleware`), enforces rate limit (`25/hr/IP`), classifies strictly into the 4 water categories (discarding unrelated speech with HTTP `422`), and redacts spoken emails/phone numbers.
3. **Client Autofill:** Automatically checks matched water categories and fills the `Additional details` box so the resident can review before submitting.

### Flow 3: Community Report Synthesis (Google Sign-In Gated)
- **Community Report (`CommunityReportPage.tsx` → `POST /api/reports/summary`):** Verifies Google Firebase ID token, fetches up to 200 active complaints within the 30-day retention floor (`all`/`30d` capped at 30 days, or `7d`), filters out any out-of-scope or expired records via `filterInScopeComplaints`, synthesizes structured metrics + formal prose in `en`/`pt`/`es` via `reportSynthesizer.js`, and returns structured JSON + copyable `plainTextReport`.

---

## 5. Dev Workflow & Gotchas

### Useful Commands
| Command | What It Does |
| :--- | :--- |
| `npm test` | Runs Node unit & HTTP integration tests (`tests/*.test.js`) |
| `bun run typecheck` | Runs strict TypeScript check (`tsc --noEmit`) across `src/` |
| `bun run build` | Compiles production SPA into `dist/` via Vite |
| `bun run dev` | Starts Vite dev server with `/api` proxy to `127.0.0.1:8080` |
| `bun run start` | Runs `node server.js` serving `dist/` and `/api/*` |
| `node --check server.js serverSecurity.js categoryClassifier.js voiceDecoder.js reportSynthesizer.js` | Quick syntax verification for plain-JS ESM backend files |

> **Deployment:** Cloud Run deploys use `gcloud alpha run deploy` with `--source . --no-build --base-image=nodejs22 --run-upload` (requiring `bun run build` locally beforehand so `dist/` and `node_modules/` are present). Firestore rules are deployed via `gcloud alpha firebase security-rules release "cloud.firestore/complaint-board-db" --source=firestore.rules`.

### Non-Obvious Quirks & Setup Pitfalls
1. **Build before deploying (`--no-build`):** Because Cloud Run runs the uploaded workspace directly without Cloud Build, you **must** run `bun run build` before deploying—otherwise Cloud Run serves a stale `dist/` directory.
2. **Backend files are plain ESM JS, not TypeScript:** `tsconfig.json` only includes `src/` and `firebase-applet-config.json`. Always run `node --check` and `npm test` after modifying backend JS modules.
3. **4-category allowlist sync:** Adding or renaming a water category requires updating `src/types.ts` (plus `src/i18n/translations.ts` and `WaterCategoryCard.tsx`) and `ALLOWED_CATEGORY_LIST` / rules in `categoryClassifier.js`.
4. **30-day retention enforcement layers:** Firestore's native TTL on `expiresAt` deletes expired documents asynchronously (within 24–72h). Never remove the `createdAt >= cutoff` query filters in `src/complaintsService.ts` and `server.js` or `purgeExpiredComplaints`, which ensure instant 30-day expiration in the UI and reports.
5. **CSP & Microphone Policy:** `server.js` sets strict `Content-Security-Policy` and `Permissions-Policy: microphone=(self)`. If you add new external scripts, fonts, or auth frames, update the CSP header in `server.js`.
