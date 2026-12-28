URL: https://pinoy-food-guard-2857.ai.studio

Short Description
Pinoy Food Guard (Bantay-Kalusugan) is a full-stack web app that lets users snap or upload food label photos to receive an instant health safety score (0–100), risk flags, Taglish nutrition guidance, and healthier local supermarket alternatives tailored to the Filipino diet.
Full Portfolio Write-Up

Overview
Many everyday packaged foods in the Philippines contain high levels of hidden sodium, added sugars, and additives listed under local or technical names. Pinoy Food Guard helps families make safer grocery choices by pairing multimodal image analysis with personalized dietary guard modes and FDA Philippines-informed guidelines.

Key Features
Photo & Drag-and-Drop Label Scanner: Upload or snap a nutrition label to receive structured JSON analysis powered by server-side Gemini Vision calls with automatic retry, exponential backoff, and fallback models.
Personalized Guard Modes: Switch between Pangkalahatan (General), Puso / BP (Hypertension) with stricter sodium flagging, and Asukal (Diabetic) with stricter added-sugar scrutiny.
Actionable Local Guidance: Displays a color-coded 0–100 Safety Score (Healthy, Moderate, Caution), flagged high-risk ingredients (including Patis, Toyo, and Vetsin/MSG), plain-language Taglish tips (Pinoy Nutri-Gabay), and healthier alternatives available in Philippine supermarkets.
History & Gamified Progress Dashboard (Bantay-Kasaysayan): Tracks past scans in real time with a 7-day health trend chart, weekly average score, XP/level progression, daily streaks, and unlockable health badges (Anting-Anting).
Secure Architecture: Keeps all Gemini API calls on an Express server (process.env.GEMINI_API_KEY) rather than the browser, gates user data behind Google Sign-In, and enforces per-user ownership and immutable scan/badge integrity via Firestore Security Rules and atomic transactions.

Tech Stack
Frontend: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Recharts, Lucide React, React Dropzone, Canvas Confetti
Backend & AI: Node.js, Express, @google/genai (server-side structured output with retry & fallback chain)
Auth & Database: Firebase Authentication (Google Sign-In), Cloud Firestore (real-time listeners, transactions, custom security rules)
