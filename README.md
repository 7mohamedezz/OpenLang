# OpenLang — AI Language Tutor

An open-source language learning platform built with **React**, **Node.js**, **TypeScript**, and **MongoDB**. OpenLang combines structured CEFR lesson content, server-graded exercises, spaced-repetition vocabulary review, and optional AI-supported conversation practice.

## Current status

- **English A1 is ready to study.** All 45 lessons across 3 units are authored and marked `reviewed`.
- **A2–C2 are draft roadmap outlines.** The 225 lessons are visible in the roadmap for planning, but are disabled until authored and reviewed.
- **AI practice requires a provider API key.** Chat, roleplay, characters, debates, and the call simulator use Groq, OpenAI, Google Gemini, or an OpenAI-compatible local endpoint (for example Ollama). Without a configured provider, the app shows the provider error instead of scripted replies.
- **This is a local single-user app.** Progress is tied to an anonymous browser-generated `x-user-id`. There are no accounts or authentication, and API keys are stored in the local MongoDB database. Do not expose the API publicly or treat the `x-user-id` header as a security boundary.

See [`docs/PRODUCT_ROADMAP.md`](docs/PRODUCT_ROADMAP.md) for the staged plan and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for implementation details.

## Features

- **Lessons**: vocabulary, grammar notes, and interactive practice (multiple choice, fill blank, word order, matching, listening, and speaking). Speaking exercises compare a browser speech-to-text transcript for self-checking; they do not score pronunciation.
- **AI practice modes**: free conversation, roleplay scenarios, historical and modern characters, debate scoring, and a phone-call simulator.
- **Review**: spaced-repetition vocabulary queue, vocabulary bank with mastery states, and an AI-correction mistake log.
- **Progress**: per-language enrollment, XP, streak, level progress, profile/settings, and data export/reset.
- **Installable frontend shell**: web app manifest and service worker for static assets (API calls still need the server).

## Tech stack

| Part | Stack |
|---|---|
| Client | React 19, TypeScript, Vite, lucide-react |
| Server | Node.js, Express, TypeScript, Mongoose |
| Database | MongoDB (configured/local URI, or `mongodb-memory-server` fallback persisted under `server/.data/mongodb`) |
| AI | Groq, OpenAI, Google Gemini, or any OpenAI-compatible endpoint |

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

On first server start, OpenLang tries `MONGODB_URI` if set, then `mongodb://127.0.0.1:27017/OpenLang`, and falls back to an embedded persistent `mongodb-memory-server` instance. If no settings document exists yet, a `GROQ_API_KEY` from the environment seeds the default Groq provider.

### Configure AI (optional)

In the app, open **Profile → AI**, pick a provider, paste its API key, click **Test AI Connection**, and save. Settings auto-save to MongoDB.

Alternatively, copy `server/.env.example` to `server/.env` and fill in what you need:

| Variable | Purpose |
|---|---|
| `PORT` | API server port (default `5000`) |
| `MONGODB_URI` | External/local MongoDB connection string |
| `MONGODB_DATA_DIR` | Storage directory for the embedded MongoDB fallback |
| `GROQ_API_KEY` | Default Groq key used when creating a new settings document |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Fallback keys when the matching provider is selected |

## Tests and checks

```bash
npm --prefix server test             # SRS, grading engine, content validator tests
npm --prefix server run validate:content
npm --prefix server run build
npm --prefix client run build
npm --prefix client run lint
```

The repository includes a GitHub Actions workflow that runs these checks on pushes and pull requests.

## Security and privacy notes

OpenLang is designed for local, single-user use. It binds the API server to `127.0.0.1` and restricts CORS to `http://localhost:3000`, but it has **no authentication**: anyone who can reach the server and knows or guesses an `x-user-id` can read or change that user's data. Provider API keys are stored in plaintext in the MongoDB `Settings` document, returned to the browser in settings responses, and included in data exports. Use a dedicated low-limit key and do not commit a populated `.env` or `.data` directory.

## Contributing

Contributions are welcome — code, UI/UX polish, bug fixes, and reviewed course content. Start with [`CONTRIBUTING.md`](CONTRIBUTING.md). Content changes should pass `npm --prefix server run validate:content` and follow [`docs/CONTENT_CONTRIBUTING.md`](docs/CONTENT_CONTRIBUTING.md).

## License

- Code: [AGPL-3.0](LICENSE)
- Course content: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
