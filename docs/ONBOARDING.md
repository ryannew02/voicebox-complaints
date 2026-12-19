# OndaClara — Developer Onboarding Guide

> **Tagline / Motto:** *"Sua voz, Sua comunidade."*  
> **Scope:** Independent community water & sanitation complaint ledger with zero-login reporting, photo/video evidence, anonymous voice-to-form decoding, multilingual UI (`EN` / `PT` / `ES`), and AI-synthesized civic reports for SABESP and public water authorities.

---

## 1. The 2-Minute Mental Model

OndaClara is a **single-repo React + Express monolith** backed by **Cloud Firestore Enterprise** (named database `complaint-board-db`) and deployed as a single container/source service on **Google Cloud Run**.

The key architectural idea is an **asymmetric read/write split**:
- **Public Reads (Fast & Real-Time):** The React SPA reads public `/complaints` and `/complaints/{id}/mediaChunks` directly from Firestore using `onSnapshot` listeners. `firestore.rules` allows bounded public reads (`limit <= 100` for complaints, `limit <= 50` for media chunks) and denies **all** direct client writes.
- **All Writes & Sensitive Operations (Server-Mediated):** Creating complaints, uploading/chunking media, decoding voice transcripts, generating AI community reports, checking same-browser ownership, and deleting posts all flow through `server.js` using the **Firebase Admin SDK**.
- **Privacy Isolation:** Public complaint documents never store `ownerId` or deletion codes. Ownership (`ownerId` + SHA-256 `deleteCodeHash`) lives exclusively in the server-only `/complaintOwners/{complaintId}` collection (`allow read, write: if false` for all clients).

### High-Level Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser SPA (React 19 + Vite)"]
    UI["Pages: Submit / Board / AI Report / About"]
    Voice["Web Speech API (Audio stays local)"]
    FBClient["Firebase Web SDK (Firestore Read + Silent Anon Auth + App Check)"]
  end

  subgraph Server["Express Server (server.js on Cloud Run)"]
    Sec["serverSecurity.js (Allowlists, Magic Bytes, Exploit Filter)"]
    Rate["Sliding-Window IP Rate Limiters + Honeypot"]
    VDec["voiceDecoder.js (EN/PT/ES NLP + Optional Gemini)"]
    Rep["reportSynthesizer.js (Civic Synthesis + Optional Gemini)"]
    Admin["Firebase Admin SDK (Auth, App Check, Firestore)"]
  end

  subgraph GCP["Google Cloud / Firebase"]
    PubFS[("Firestore: /complaints & /mediaChunks")]
    PrivFS[("Firestore: /complaintOwners (Server-Only)")]
    Gemini["Gemini 2.5 Flash API (Optional)"]
  end

  UI -->|"onSnapshot (Read-Only, Bounded)"| FBClient
  FBClient -->|"Public Reads"| PubFS
  Voice -->|"Plain-Text Transcript Only"| UI
  UI -->|"REST + Multipart (/api/*)"| Sec
  Sec --> Rate --> Admin
  Rate --> VDec
  Rate --> Rep
  VDec -.->|"If GEMINI_API_KEY set"| Gemini
  Rep -.->|"If GEMINI_API_KEY set"| Gemini
  Admin -->|"Atomic Write / Delete"| PubFS
  Admin -->|"Owner UID + SHA-256 Code Hash"| PrivFS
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
| `GEMINI_API_KEY` | Server (`voiceDecoder.js`, `reportSynthesizer.js`) | Enables live Gemini 2.5 Flash synthesis for AI reports & voice decoding. If omitted, built-in deterministic engines run automatically. | Google AI Studio / Gemini API console |
| `APP_CHECK_ENFORCED` | Server (`server.js`) | Set to `'true'` to reject `/api/*` requests missing a valid `X-Firebase-AppCheck` header. | `true` (enable once App Check is registered) |
| `VITE_RECAPTCHA_SITE_KEY` | Frontend build (`src/firebase.ts`) | Initializes Firebase App Check in the browser bundle. Must be set **before** `vite build`. | Firebase Console → App Check → Web App |
| `VITE_APPCHECK_PROVIDER` | Frontend build (`src/firebase.ts`) | Selects App Check provider: `'v3'` (default) or `'enterprise'`. | `v3` or `enterprise` |
| `DEV_OVERRIDE_DELETE_CODE` | Server (`serverSecurity.js`) | Overrides the universal moderation/dev delete code (min 12 alphanumeric chars). | Local `.env` or Cloud Secret Manager |
| `DEV_OVERRIDE_DELETE_CODE_HASH` | Server (`serverSecurity.js`) | Pre-computed 64-char SHA-256 hex digest of an override delete code (takes precedence over `DEV_OVERRIDE_DELETE_CODE`). | Generated locally via SHA-256 of normalized code |

> **Note:** Client Firebase config (`projectId`, `firestoreDatabaseId`, etc.) is loaded from `firebase-applet-config.json`. Never commit `.env` files—both `.gitignore` and `.gcloudignore` exclude `.env*`.

---

## 3. Codebase Cheat Sheet ("Where do I find...?")

| Task | Exact Path(s) |
| :--- | :--- |
| **App shell, routes (`/`, `/complaints`, `/report`, `/about`), language state** | `src/App.tsx`, `src/main.tsx`, `index.html` |
| **Water-only categories & shared TypeScript types** | `src/types.ts` (client), `serverSecurity.js` (server allowlist), `firebase-blueprint.json` (schema doc) |
| **EN / PT / ES UI translations & motto** | `src/i18n/translations.ts` |
| **Submit complaint form & one-time delete code UI** | `src/components/SubmitComplaintPage.tsx` |
| **Anonymous voice recorder (Web Speech API)** | `src/components/VoiceComplaintRecorder.tsx` |
| **Public complaints board, multiselect filters & Delete-with-code UI** | `src/components/ComplaintsBoardPage.tsx` |
| **Lazy photo/video chunk assembly & lightbox modal** | `src/components/ComplaintMediaGallery.tsx` |
| **AI Community Report page (Copy & Print/PDF)** | `src/components/CommunityReportPage.tsx` |
| **About Us page (Problem, Solution, SABESP disclaimer)** | `src/components/AboutPage.tsx` |
| **Client-side image compression & Blob utilities** | `src/utils/mediaUpload.ts` |
| **Firestore listeners & `/api/*` client calls** | `src/complaintsService.ts` |
| **Firebase Web SDK init, Silent Anonymous Auth & App Check** | `src/firebase.ts` |
| **Global design tokens, blue/accent theme & print styles** | `src/index.css` |
| **Express API endpoints, rate limiters, CSP headers & Admin SDK** | `server.js` |
| **Input sanitization, exploit checks, magic bytes & override resolver** | `serverSecurity.js` |
| **Multilingual voice-to-categories decoder** | `voiceDecoder.js` |
| **AI / deterministic report generator for SABESP & gov** | `reportSynthesizer.js` |
| **Firestore Security Rules** | `firestore.rules` |

---

## 4. Core Flows Walkthrough

### Flow 1: Zero-Login Complaint Submission with Media
1. **Client (`SubmitComplaintPage.tsx` → `mediaUpload.ts`):** User selects 1+ water categories, adds optional details, and optionally attaches up to 4 photos/videos (images are resized/compressed via `<canvas>` to JPEG; total media capped at 10 MB).
2. **Client (`complaintsService.ts` → `firebase.ts`):** `createComplaint()` attempts `getOptionalAnonymousIdToken()` (silent `signInAnonymously()`) + `getAppCheckToken()`, packs binary files into `FormData` (with the invisible `website` honeypot), and streams `POST /api/complaints` via `XMLHttpRequest` for live `%` upload progress.
3. **Server (`server.js` → `serverSecurity.js`):**
   - Silently returns a fake `201` if the `website` honeypot is populated.
   - Pre-checks IP rate limit (`5/hr`), verifies optional Bearer token (rejecting forged tokens), validates fields against water-only allowlists and XSS/SQLi/NoSQL patterns, inspects binary **magic bytes** of every uploaded file, and atomically reserves a rate-limit slot.
   - Generates a random 12-char `OC-XXXX-XXXX-XXXX` deletion code, hashes it with SHA-256, and writes `/complaints/{id}` (no `ownerId`) + `/complaintOwners/{id}` (`ownerId` + `deleteCodeHash`) atomically, followed by batched 500 KB base64 chunks in `/complaints/{id}/mediaChunks/{mediaId}_{index}`. Invalidates `reportCache`.
4. **UI Feedback:** Returns `{ id, deleteCode }`; the form displays the one-time deletion code card while the `/complaints` `onSnapshot` listener receives the new post in real time.

### Flow 2: Anonymous Voice-to-Form Autofill
1. **Client (`VoiceComplaintRecorder.tsx`):** Uses browser `SpeechRecognition` (`en-US`, `pt-BR`, `es-ES`) to transcribe speech live—**no audio blob is ever created or uploaded**.
2. **Server (`POST /api/voice/decode` → `voiceDecoder.js`):** Rate-limited (`25/hr/IP`). Strips diacritics (`NFD`) for accent-safe EN/PT/ES water category matching, redacts accidentally spoken emails/phones, checks for exploit patterns, and optionally refines via Gemini 2.5 Flash if `GEMINI_API_KEY` is set.
3. **Client Autofill:** Automatically checks matched water categories and fills the `Additional details` box so the resident can edit before submitting.

### Flow 3: Dual-Mode Owner Deletion & AI Report Synthesis
- **Deletion (`ComplaintsBoardPage.tsx` → `DELETE /api/complaints/:id`):** Same-browser owners (discovered via `GET /api/my-complaints` when Anonymous Auth is active) get a direct **Delete** button; cross-device users click **Delete with code** and submit their `OC-XXXX-XXXX-XXXX` code. Server checks `ownerId === callerUid` OR timing-safe SHA-256 match against `deleteCodeHash` (or dev override hash), then batch-deletes all `mediaChunks`, `/complaints/{id}`, and `/complaintOwners/{id}`.
- **AI Report (`CommunityReportPage.tsx` → `POST /api/reports/summary`):** Fetches up to 200 complaints for the chosen timeframe (`all`/`30d`/`7d`), checks a 2-minute server cache, synthesizes structured metrics + formal prose in `en`/`pt`/`es` via `reportSynthesizer.js` (Gemini 2.5 Flash if configured, deterministic Civic Synthesis Engine otherwise), and returns both structured JSON and a copyable `plainTextReport`.

---

## 5. Dev Workflow & Gotchas

### Useful Commands
| Command | What It Does |
| :--- | :--- |
| `bun run typecheck` | Runs strict TypeScript check (`tsc --noEmit`) across `src/` |
| `bun run build` | Compiles production SPA into `dist/` via Vite |
| `bun run dev` | Starts Vite dev server with `/api` proxy to `127.0.0.1:8080` |
| `bun run start` | Runs `node server.js` serving `dist/` and `/api/*` |
| `node --check server.js serverSecurity.js voiceDecoder.js reportSynthesizer.js` | Quick syntax verification for plain-JS ESM backend files |

> **Deployment:** Cloud Run deploys use `gcloud alpha run deploy` with `--source . --no-build --base-image=nodejs22 --run-upload` (requiring `bun run build` locally beforehand so `dist/` and `node_modules/` are present). Firestore rules are deployed separately via `gcloud alpha firebase security-rules release "cloud.firestore/complaint-board-db" --source=firestore.rules`.

### Non-Obvious Quirks & Setup Pitfalls
1. **Build before deploying (`--no-build`):** Because Cloud Run runs the uploaded workspace directly without Cloud Build, you **must** run `bun run build` before deploying—otherwise Cloud Run serves a stale `dist/` directory.
2. **Backend files are plain ESM JS, not TypeScript:** `tsconfig.json` only includes `src/` and `firebase-applet-config.json`. Changes in `server.js`, `serverSecurity.js`, `voiceDecoder.js`, or `reportSynthesizer.js` are **not** checked by `bun run typecheck`—always run `node --check` on them.
3. **Category allowlist must stay synced in two places:** Adding or renaming a water category requires updating **both** `src/types.ts` (plus labels in `src/i18n/translations.ts`) and `ALLOWED_CATEGORIES` in `serverSecurity.js`.
4. **Firebase Anonymous Auth Console toggle:** If Anonymous Sign-In is disabled in Firebase Console (`ADMIN_ONLY_OPERATION`), submissions still succeed via one-time deletion codes, but same-browser instant **Delete** won't activate until Anonymous Auth is enabled.
5. **Dev override delete code fallback:** `serverSecurity.js` currently defines a temporary default fallback constant for `DEV_OVERRIDE_DELETE_CODE` for local/demo moderation. **Remove that default before broad public launch** and configure it strictly via Secret Manager / env vars if needed.
6. **CSP & Microphone Policy:** `server.js` sets strict `Content-Security-Policy` and `Permissions-Policy: microphone=(self)`. If you add new external scripts, fonts, or APIs, update the CSP header in `server.js` or the browser will block them.
7. **No automated test runner or linter yet:** `package.json` has no `test` or `lint` script—validation checks currently rely on `typecheck`, `node --check`, and ad-hoc verification scripts.
