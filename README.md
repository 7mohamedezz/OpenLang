# OpenLang — AI Language Tutor (A1 to C2 English)

An open-source language learning platform built with **React**, **Node.js**, **TypeScript**, and **MongoDB (Mongoose)**. OpenLang combines structured CEFR course content, lesson practice, review, and optional AI-supported conversation.

The product roadmap prioritizes a dependable, reviewed English learning path before adding more languages. See [`docs/PRODUCT_ROADMAP.md`](docs/PRODUCT_ROADMAP.md) for the staged plan and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for implementation status.

Courses live in `server/src/content/<language>/`. English is the first pack; adding a language means adding a folder and one registry entry, not changing app code. The design is documented in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 🌟 Key Features

### 1. Complete English CEFR Roadmap (A1 to C2)
- **A1 Beginner**: Foundations, greetings, ordering coffee, daily routine.
- **A2 Elementary**: Past experiences, city navigation, asking directions, travel stories.
- **B1 Intermediate**: Job interviews, career ambitions, resolving travel conflicts.
- **B2 Upper-Intermediate**: AI ethics debates, digital wellbeing, deep discussions.
- **C1 Advanced**: Executive diplomacy, negotiations, Socratic rhetoric, subtle nuance.
- **C2 Mastery**: Philosophical paradoxes, British vs. American wit, irony, and rapid spontaneous fluency.
- **Progress Tracking**: XP rewards, streak counter with flame animation, completed lesson tracking, and level upgrades.
- **English roadmap**: 6 CEFR levels, 3 units per level, and 15 lesson entries per unit. Content depth varies; the roadmap count does not mean every lesson is equally complete. See the architecture doc for current content status.

### 2. Comprehensive Learning Modes
- 💬 **Interactive Chat**: Free-form conversation with real-time speech-to-text, TTS playback, grammar corrections, and native-sounding alternatives.
- 🎭 **Roleplay Scenarios**: Real-world roleplay (London Café, Airport Customs, Tech Job Interview, Doctor Visit, Hotel Complaint, Salary Review) with live goal checklists.
- 🏛️ **Historical & Modern Characters**: Converse with Socrates, Sherlock Holmes, Jane Austen, Steve Jobs, and Oxford Linguist Prof. Eleanor Vance.
- ⚖️ **Oxford Debates Arena**: Challenge an AI opponent on controversial topics, choose Pro or Con, and receive argument scores on logic, vocabulary, and grammar.
- 📞 **Phone Call Simulator**: Realistic smartphone call interface with dialing tones, live audio waveform visualizer, mute, speakerphone, and post-call analysis scorecard.
- 🧩 **Grammar Lab & Sentence Master**: Cloze tests, word unscramblers, and error correction drills with instant explanations.
- 📚 **Vocabulary Bank**: Saved target vocabulary with CEFR tags, audio pronunciation, and mastery status toggles (*Learning* ➔ *Reviewing* ➔ *Mastered*).
- ⚠️ **Mistakes Tracker**: Personal grammar error log capturing all past mistakes with category breakdowns (tense, prepositions, grammar, vocabulary).

### 3. Cloud APIs & Resilient Architecture
- Supports **Groq** (`llama-3.3-70b-versatile`), **OpenAI** (`gpt-4o-mini`), and **Google Gemini**.
- **AI Provider Required**: Configure a provider and API key in settings. If the provider is unavailable, OpenLang reports the error instead of returning scripted chat replies.
- **Database**: Mongoose models (`Enrollment`, `ItemProgress`, `VocabItem`, `MistakeItem`, `Settings`) with automatic support for external MongoDB URIs or built-in in-memory fallback. Progress is tracked per language, so one learner can study several courses.

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js (v18+)
- npm (v9+)

### 2. Run Both Backend and Frontend

```bash
# Start the backend and frontend together from the project root
npm run dev
```

Visit **http://localhost:3000** in your browser.

---

## ⚙️ Settings, User Profile & AI Intelligence Page

Navigate to the dedicated **Profile & AI** tab or click the **Settings** button in the navbar to configure:

### 👤 User Profile & Goals
- **Avatar & Identity**: Choose custom avatar emojis and set your display name.
- **Native Language**: Select from 12+ native languages (Spanish, French, Arabic, Japanese, German, etc.) to tailor grammar explanations.
- **CEFR Mastery Level**: Set and view your current proficiency (A1 to C2) with target competencies.
- **Daily Commitment**: Set daily goals (5, 15, 30, or 45 mins/day).
- **Achievements Showcase**: Unlock 8 milestone trophies based on XP, streaks, and practice time.

### 🤖 AI Model & Intelligence Engine
- **Providers Supported**:
  - **Groq Cloud**: `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `mixtral-8x7b-32768`, `gemma2-9b-it` (Ultra-fast, sub-300ms).
  - **OpenAI**: `gpt-4o-mini`, `gpt-4o`, `gpt-3.5-turbo`.
  - **Google Gemini**: `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro`.
  - **Ollama / Local LLM**: Connect directly to local endpoints (`http://localhost:11434/v1`).
- **Live AI Connection Tester**: Test your credentials and measure round-trip latency in real-time.
- **Saved Provider Settings**: API keys and selected models are stored separately for each provider in the MongoDB `Settings` document when you click **Save Settings**. If no MongoDB server is available, the embedded MongoDB fallback stores its data under `server/.data/mongodb` so settings survive restarts.
- **Tutor Persona**: Choose between *Friendly Companion*, *Oxford Professor*, *Executive Coach*, or *Casual Native Friend*.
- **Correction Strictness**: Toggle between *Gentle* (fluency first), *Balanced*, and *Strict* (academic nuance).

### 🎙️ Voice & Audio Speech Tuning
- **Accents**: US, UK, Australian, Canadian, and Indian English.
- **Speech Synthesis**: Live browser voice picker with rate (0.6x - 1.4x) and pitch controls.
- **Interactive Audio**: Web Audio API milestone chimes and audio feedback.
