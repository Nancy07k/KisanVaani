# KisanVaani (किसान वाणी)

**Team:** Bhoomimitr  
**Project Type:** Voice-first, multilingual AI agricultural assistant for Indian farmers (Hindi & Bhojpuri)

KisanVaani helps Indian farmers ask agricultural questions by voice or text in Hindi and Bhojpuri, hear spoken answers aloud, view real-time weather forecasts with farming advisories, check cautious crop symptom observations from photos, and explore verified government agricultural schemes.

---

## Core Features

- **Voice-First Multilingual Q&A (`hi` & `bho`)**:
  - Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) for Hindi and Bhojpuri speech-to-text.
  - Shows recognized transcript before sending so farmers can review or edit.
  - Graceful text fallback and clear error recovery when mic permission is denied, speech is silent, or browser speech is unsupported.
  - Browser `SpeechSynthesis` playback with Play, Stop, and Replay controls and Hindi voice selection.
- **Safe AI Agricultural Guidance (Google Gemini API)**:
  - Server-side Gemini integration with agricultural safety guardrails (asks clarifying questions, avoids hazardous chemical mixing/unverified dosages, refers serious cases to local KVKs, never invents weather or scheme rules).
  - Bounded conversation context for follow-up questions.
- **Real-Time Weather & Advisories (Open-Meteo)**:
  - Live weather lookup by district/city name or explicit browser GPS coordinates (no API key required).
  - Displays temperature, humidity, wind speed, precipitation, 3-day forecast, and practical field advisories.
  - Verified weather values can be attached as context to AI chat.
- **Crop Image Assistance**:
  - Secure in-memory upload (`JPG`, `PNG`, `WebP` up to 5 MB) with MIME + magic-byte validation.
  - Explicit privacy disclosure: images are processed in memory only and never stored on disk or database.
  - Cautious possible-symptom analysis with KVK disclaimer (never presented as a guaranteed diagnosis).
- **Government Agricultural Schemes**:
  - Curated directory (PM-KISAN, PMFBY, KCC, Soil Health Card, PKVY, PMKSY, e-NAM) with official `.gov.in` links, required documents, helplines, and `lastVerified` dates.
- **Conversation Persistence (Optional MongoDB)**:
  - Persists and lists/deletes conversations when `MONGODB_URI` is configured; gracefully runs in stateless session mode when omitted.

---

## Repository Structure

```text
KisaanVaani/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/         # Navbar, LanguageSelector, VoiceAssistant, ChatWindow, ChatMessage, VoiceControls, WeatherCard, ImageUpload, HistorySidebar
│   │   ├── pages/              # Home, Weather, CropCheck, Schemes
│   │   ├── hooks/              # useSpeechRecognition.js
│   │   ├── services/           # api.js, speechRecognition.js, speechSynthesis.js
│   │   └── utils/              # translations.js
│   └── package.json
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── config/             # db.js
│   │   ├── controllers/        # chatController.js, weatherController.js, cropController.js, schemeController.js
│   │   ├── middleware/         # errorMiddleware.js (requestId, rate limiters, AppError, error handler)
│   │   ├── models/             # Conversation.js
│   │   ├── routes/             # chatRoutes.js, weatherRoutes.js, cropRoutes.js, schemeRoutes.js
│   │   ├── services/           # aiService.js, weatherService.js, cropService.js, schemeService.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Environment Configuration

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and configure:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | Express server port |
| `NODE_ENV` | No (`development`) | Runtime mode |
| `CORS_ORIGIN` | Yes in prod | Allowed frontend origin (e.g. `http://localhost:5173` or your Vercel URL) |
| `GEMINI_API_KEY` | **Yes** (for AI chat & crop image) | Google Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | No (`gemini-3.1-flash-lite`) | Gemini model ID |
| `MONGODB_URI` | Optional | MongoDB Atlas URI for persistent chat history (app works in stateless mode if blank) |
| `AI_TIMEOUT_MS` | No (`20000`) | Timeout for Gemini API calls |
| `WEATHER_TIMEOUT_MS` | No (`10000`) | Timeout for Open-Meteo API calls |

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env` when deploying against a remote backend:

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Leave empty in local development (Vite proxies `/api` to `http://localhost:5000`). Set to your deployed Express URL in production. |

---

## Exact Commands to Run

### Option 1 — Run with Docker (One Command, No `.env` Required)
```bash
docker compose up --build
```
Open **`http://localhost:3000`** in Chrome or Edge.
- Works out of the box without any `.env` file or secret keys (UI loads, `/api/schemes` and `/api/weather` work, and AI chat/crop check display a configuration notice until `GEMINI_API_KEY` is provided).
- To enable live AI responses in Docker, pass `GEMINI_API_KEY` in a root `.env` file (see `.env.example`) or export it in your shell before running `docker compose up --build`.

### Option 2 — Run Locally with Node.js

#### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Run Development Servers

**Option A — Single Command (Recommended, starts both backend & frontend):**
```bash
npm run dev
```

**Option B — Two Separate Terminals:**

Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in Chrome or Edge for full Web Speech API support.

### 3. Run Tests & Production Build

Backend tests:
```bash
cd server
npm test
```

Frontend tests & build:
```bash
cd client
npm test
npm run build
```

---

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server status, AI key status, and MongoDB connection state |
| `POST` | `/api/chat` | Validate question, call Gemini AI with bounded context, return answer |
| `GET` | `/api/chat/history` | List saved conversations (when MongoDB is connected) |
| `GET` | `/api/chat/history/:id` | Retrieve a single saved conversation |
| `DELETE` | `/api/chat/history/:id` | Delete a saved conversation |
| `POST` | `/api/weather` | Fetch real-time weather & 3-day forecast from Open-Meteo |
| `POST` | `/api/crop/analyze` | Validate uploaded crop image (in-memory) and analyze possible symptoms via Gemini |
| `GET` | `/api/schemes` | Retrieve curated official Indian agricultural schemes |

---

## Security & Agricultural Safety Notes

- API keys and database URIs stay strictly on the backend (`server/.env`) and are never exposed in the React bundle.
- Rate limiting is enabled on `/api/chat`, `/api/weather`, and `/api/crop/analyze`.
- Uploaded crop images are validated by MIME type, 5 MB size cap, and binary magic bytes, and are never persisted.
- Production deployments must use HTTPS so browser microphone access and geolocation work reliably.
- Browser speech recognition and synthesis for Bhojpuri use Hindi (`hi-IN`) browser capabilities when dedicated Bhojpuri voices are absent; native review of transcripts is recommended.
