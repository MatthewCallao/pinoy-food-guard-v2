# 🛡️ Pinoy Food Guard (*Bantay-Kalusugan*)

**Scan food labels for instant health safety analysis tailored to the Filipino diet and FDA Philippines standards.**

Pinoy Food Guard is a full-stack web application that lets users snap or upload photos of food nutrition labels and ingredient lists to get a **0–100 Health Safety Score**, flagged high-risk ingredients, Taglish nutrition guidance, healthier Philippine supermarket alternatives, and gamified progress tracking.

---

## ✨ Features

- **📸 Food Label Scanner** — Drag-and-drop or upload food label images (`JPG`, `PNG`, etc.) with live preview and animated analysis feedback.
- **🎯 Personalized Guard Modes**
  - **Pangkalahatan (General):** Balanced nutrition and additive review.
  - **Puso / BP (Hypertension):** Strict penalties for sodium levels above 140mg/serving and salty ingredients (*Patis*, *Toyo*, salt).
  - **Asukal (Diabetic):** Strict scrutiny of added sugars, syrups, and high-glycemic ingredients.
- **📊 Structured Safety Report**
  - Animated **0–100 Safety Score Gauge** (*Healthy*: 80–100, *Moderate*: 50–79, *Caution*: 0–49).
  - **Critical Risk Flags** highlighting additives, preservatives, and local terms (*Patis*, *Toyo*, *Vetsin/MSG*).
  - **Pinoy Nutri-Gabay** with culturally relevant Taglish advice.
  - **Masustansyang Alternatibo** suggesting healthier swaps found in PH supermarkets.
- **📈 History & Gamified Dashboard (*Bantay-Kasaysayan*)**
  - Real-time 7-day health score trend chart (Recharts) and weekly average card.
  - XP and leveling system, daily scan streaks, and total scan counter.
  - Unlockable **Anting-Anting** badges (*Alamat ng Pagdiskubri*, *Tibay ng Loob*, *Huwaran ng Kalusugan*, *Sodium Slayer*).
- **🔒 Server-Side AI & Secured Data**
  - All Gemini API calls run on the Express backend using `process.env.GEMINI_API_KEY` (never exposed to the client bundle).
  - Automatic retry with exponential backoff, jitter, and fallback across `gemini-3.5-flash-lite`, `gemini-flash-latest`, and `gemini-3.1-flash-lite`.
  - Friendly error messages for `503`/`429` spikes with a one-tap **Retry** button that reuses the last scanned image.
  - Google Sign-In authentication and Firestore Security Rules enforcing per-user access and immutable scan/badge records.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Recharts, Lucide React, React Dropzone, Canvas Confetti |
| **Backend** | Node.js, Express, `tsx`, `cors`, `dotenv` |
| **AI** | `@google/genai` (server-side structured JSON output with retry & model fallback) |
| **Auth & DB** | Firebase Authentication (Google Sign-In), Cloud Firestore |

---

## 📁 Project Structure

```text
├── server.ts                  # Express server, Vite middleware, and /api/analyze-food
├── src/
│   ├── App.tsx                # Auth gating, Firestore listeners, scan transactions, views
│   ├── types.ts               # Shared TypeScript interfaces
│   ├── index.css              # Tailwind v4 theme & custom wellness palette
│   ├── lib/
│   │   └── firebase.ts        # Firebase app, Auth, and Firestore initialization
│   ├── services/
│   │   └── geminiService.ts   # Client wrapper calling POST /api/analyze-food
│   └── components/
│       ├── IngredientScanner.tsx  # Dropzone & camera image upload
│       ├── AnalysisDisplay.tsx    # Score report, risk flags, advice, alternatives
│       ├── ScoreGauge.tsx         # Animated SVG circular score gauge
│       └── HistoryDashboard.tsx   # Weekly trend chart, stats, and badges
├── firestore.rules            # Per-user Firestore security rules & schema checks
├── firebase-blueprint.json    # Firestore data schema blueprint
├── firebase-applet-config.json # Firebase client configuration
├── security_spec.md           # Security invariants and denial test notes
├── vite.config.ts             # Vite build configuration
└── .env.example               # Environment variable template
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ (recommended)
- A Google Gemini API key
- A Firebase project with **Google Sign-In** and **Cloud Firestore** enabled

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and set your values:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

### 3. Configure Firebase

Update `firebase-applet-config.json` with your Firebase project config and deploy `firestore.rules` to your Firestore database:

```bash
firebase deploy --only firestore:rules
```

> **Note:** Queries combining `where('userId', '==', ...)` and `orderBy(...)` on `scans` (`timestamp desc`) and `badges` (`unlockedAt desc`) require composite indexes in Firestore.

### 4. Run Locally

```bash
npm run dev
```

The server starts on `http://localhost:3000` (with Vite middleware in development).

---

## 📜 Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server (`tsx server.ts`) |
| `npm run build` | Build production frontend bundle to `dist/` |
| `npm run start` | Run server (`tsx server.ts`) |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` build output |

---

## 🔌 API Endpoints

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{ status: 'ok', database: 'firebase-firestore' }`) |
| `POST` | `/api/analyze-food` | Accepts `{ base64Image, mimeType, mode }` (up to 20MB JSON) and returns structured `FoodAnalysis` JSON |
| `POST` | `/api/audit-log` | Logs scan events for server-side visibility |

---

## 🗄️ Firestore Data Model

- **`/scans/{scanId}`** — Immutable scan records (`id`, `productName`, `healthScore`, `timestamp`, `healthMode`, `userId`)
- **`/stats/{userId}`** — Per-user gamification stats (`xp`, `level`, `streak`, `lastScanDate`, `totalScans`, `userId`)
- **`/badges/{badgeId}`** — Immutable unlocked badges (`id`, `name`, `description`, `icon`, `unlockedAt`, `userId`)

See `firestore.rules` and `security_spec.md` for full validation constraints and access invariants.

---

## 📸 Screenshots

Add your portfolio images inside a `docs/` or `screenshots/` folder and reference them here:

```markdown
![Pinoy Food Guard Hero](docs/hero.png)
![Analysis & Concept](docs/concept.png)
![Bantay-Kasaysayan Dashboard](docs/dashboard.png)
```

---

## ⚠️ Disclaimer

Pinoy Food Guard provides AI-assisted educational guidance based on visible label text and is **not** a substitute for professional medical or nutritional advice.

---

## 📄 License

Licensed under the Apache License 2.0 (see `SPDX-License-Identifier: Apache-2.0` headers in source files).
