# OpenLang — AI Language Tutor

An open-source language learning platform built with **React**, **Node.js**, **TypeScript**, and **MongoDB**. OpenLang combines structured CEFR lesson content, server-graded exercises, spaced-repetition vocabulary review, and optional AI-supported conversation practice.

## Current status

- **English A1 is ready to study.** All 45 lessons across 3 units are authored and marked `reviewed`.
- **A2–C2 are draft roadmap outlines.** The 225 lessons are visible in the roadmap for planning, but are disabled until authored and reviewed.
- **AI practice requires a provider API key.** Chat, roleplay, characters, debates, and the call simulator use Groq, OpenAI, Google Gemini, or an OpenAI-compatible local endpoint (for example Ollama). Without a configured provider, the app shows the provider error instead of scripted replies.
- **AI voice is optional and supports ElevenLabs, Deepgram, and Groq.** Text-to-speech and microphone transcription route through the server when a provider is configured; otherwise the app uses browser Web Speech. Voice provider keys are entered in the app under **Profile → Voice** and stored encrypted at rest.
- **This is a local single-user app.** Progress is tied to an anonymous browser-generated `x-user-id`. There are no accounts or authentication, and AI provider keys are stored in the local MongoDB database. Do not expose the API publicly or treat the `x-user-id` header as a security boundary.

See [`docs/PRODUCT_ROADMAP.md`](docs/PRODUCT_ROADMAP.md) for the staged plan and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for implementation details.

## Features

- **Lessons**: vocabulary, grammar notes, and interactive practice (multiple choice, fill blank, word order, matching, listening, and speaking). Speaking exercises compare a browser speech-to-text transcript for self-checking; they do not score pronunciation.
- **AI practice modes**: free conversation, roleplay scenarios, historical and modern characters, debate scoring, and a phone-call simulator.
- **Review**: spaced-repetition vocabulary queue, vocabulary bank with mastery states, and an AI-correction mistake log.
- **Optional AI voice (ElevenLabs)**: server-side text-to-speech and speech-to-text used by existing listening buttons, auto-speak tutor replies, and conversation-practice microphones. Falls back to browser Web Speech with a short notice if a provider call fails. Provider setup and testing live under **Profile → Voice** (local app, no admin login).
- **Progress**: per-language enrollment, XP, streak, level progress, profile/settings, and data export/reset.
- **Installable frontend shell**: web app manifest and service worker for static assets (API calls still need the server).

## Tech stack

| Part | Stack |
|---|---|
| Client | React 19, TypeScript, Vite, lucide-react |
| Server | Node.js, Express, TypeScript, Mongoose |
| Database | MongoDB (configured/local URI, or `mongodb-memory-server` fallback persisted under `server/.data/mongodb`) |
| AI | Groq, OpenAI, Google Gemini, or any OpenAI-compatible endpoint |
| Voice | Browser Web Speech fallback; optional ElevenLabs TTS/STT server provider |

Course content lives in `server/src/content/<language>/`. English is the first course pack; adding another language is intended to be a content folder plus one registry entry. See [`docs/CONTENT_CONTRIBUTING.md`](docs/CONTENT_CONTRIBUTING.md).

## Quick start

### Prerequisites

- Node.js **20.19+ or 22.12+** (required by Vite 8)
- npm 9+
- MongoDB is optional

### Install and run

```bash
npm run install:all
npm run dev
```

Visit **http://localhost:3000**. The client dev server runs on port 3000 and proxies `/api` to the server on port 5000.

On first server start, OpenLang tries `MONGODB_URI` if set, then `mongodb://127.0.0.1:27017/OpenLang`, and falls back to an embedded persistent `mongodb-memory-server` instance. API keys are never read from the environment; enter them in the app.

### Configure AI (optional)

In the app, open **Profile → AI**, pick a provider, paste its API key, click **Test AI Connection**, and save. Settings auto-save to MongoDB. Each user enters their own key in the app; nothing key-related goes in `.env`.

Optional server settings live in `server/.env`:

| Variable | Purpose |
|---|---|
| `PORT` | API server port (default `5000`) |
| `MONGODB_URI` | External/local MongoDB connection string |
| `MONGODB_DATA_DIR` | Storage directory for the embedded MongoDB fallback |
| `VOICE_PUBLIC_ROUTES_ENABLED` | In production, must be `true` to enable `/api/voice/*` routes |
| `VOICE_MAX_TEXT_CHARS` / `VOICE_MAX_AUDIO_BYTES` | Public request size limits (defaults: 1000 chars, 10 MB; audio clamped to 25 MB) |
| `VOICE_RATE_LIMIT_PER_MINUTE` / `VOICE_DAILY_REQUEST_CAP` | In-memory public voice limits (defaults: 20/min per IP, 200/day) |
| `VOICE_CACHE_TTL_DAYS` | TTL for the MongoDB voice audio cache (default: 7 days) |

### Configure AI voice (optional)

1. Open **Profile → Voice**. Add an API key for ElevenLabs, Deepgram, and/or Groq and click **Connect / Test**. No `.env` setup is needed; the local encryption key is generated automatically under `server/.data`.
2. Pick a voice, TTS model, language/accent, and STT model; use **Test voice** and **Test microphone transcription** to verify audio and latency. Set default TTS/STT providers (Auto picks the first configured provider).
3. The app automatically uses `/api/voice/synthesize` and `/api/voice/transcribe` when a provider is configured. If no provider is configured, or a provider call fails, it falls back to browser Web Speech and shows a brief notice.

Voice provider setup endpoints are under `/api/voice/providers` and are available to the local app like the rest of the API. Public runtime endpoints are `/api/voice/status`, `/api/voice/synthesize`, and `/api/voice/transcribe`; they are meant for local use only and are disabled when `NODE_ENV=production` unless `VOICE_PUBLIC_ROUTES_ENABLED=true`. Synthesized audio is cached in MongoDB with a TTL keyed by text, provider, model, voice, language, variant, speed, and voice settings.

## Tests and checks

```bash
npm --prefix server test             # SRS, grading engine, content validator, voice tests
npm --prefix server run validate:content
npm --prefix server run build
npm --prefix client run build
npm --prefix client run lint
```

The repository includes a GitHub Actions workflow that runs these checks on pushes and pull requests.

## Security and privacy notes

OpenLang is designed for local, single-user use. It binds the API server to `127.0.0.1` and restricts CORS to `http://localhost:3000`, but it has **no user authentication**: anyone who can reach the server and knows or guesses an `x-user-id` can read or change that user's data. AI provider keys entered in **Profile → AI** are stored in the `Settings` document in plaintext, returned to the browser in settings responses, and included in data exports. Voice provider keys entered in **Profile → Voice** are separate from `Settings`: they are encrypted at rest with AES-256-GCM using a local key auto-generated under `server/.data/voice-encryption.key`, never returned to the browser (only a masked last-4 hint is shown), never logged, and excluded from exports. Public voice routes have per-IP rate limits, size limits, and a daily cap, but are still intended for local use only—keep `NODE_ENV=production` routes gated unless you add authentication. Use dedicated low-limit keys and do not commit a populated `.env` or `.data` directory.

## Contributing

Contributions are welcome — code, UI/UX polish, bug fixes, and reviewed course content. Start with [`CONTRIBUTING.md`](CONTRIBUTING.md). Content changes should pass `npm --prefix server run validate:content` and follow [`docs/CONTENT_CONTRIBUTING.md`](docs/CONTENT_CONTRIBUTING.md).

## License

- Code: [AGPL-3.0](LICENSE)
- Course content: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
