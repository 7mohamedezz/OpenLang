# Contributing to OpenLang

Welcome! OpenLang is an open-source, community-driven language learning platform built with React, Node.js, TypeScript, and MongoDB.

We welcome code contributions, UI/UX polish, bug fixes, and course curriculum improvements.

---

## 🚀 Quick Start (Development Setup)

### 1. Prerequisites
- **Node.js** (v18+ or v20+)
- **npm** (v9+)
- **Git**

MongoDB is optional: OpenLang automatically defaults to a built-in persistent storage engine (`mongodb-memory-server`) under `server/.data/mongodb` if no external database is configured.

### 2. Clone & Install

```bash
git clone https://github.com/OpenLang-org/OpenLang.git
cd OpenLang

# Install all dependencies across root, server, and client
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Run Development Servers

```bash
# Starts both frontend (port 3000) and backend (port 5000)
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Testing & Validation

Always run tests before opening a pull request:

```bash
# Run server test suites (SRS, grading engine, content validator)
npm --prefix server run test

# Run course content validator
npm --prefix server run validate:content

# Verify frontend production build and types
npm --prefix client run build
```

---

## 📚 Contributing Course Content

OpenLang course content is authored under `server/src/content/<language>/`.

When adding or revising lessons:
1. Follow the guidelines in [`docs/CONTENT_CONTRIBUTING.md`](docs/CONTENT_CONTRIBUTING.md).
2. Ensure every lesson specifies:
   - Clear, observable "I can..." objective.
   - Core vocabulary with definitions, sample sentences, and native language glosses (`translations`).
   - Focused grammar rule with examples and common pitfalls.
   - Interactive exercises (`multiple-choice`, `fill-blank`, `listen-type`, `speak`, etc.) with reliable server-side answer keys.
3. Keep publication statuses accurate:
   - `draft`: Initial scaffolding or work in progress.
   - `authored`: Written and self-tested by contributor.
   - `reviewed`: Verified by editorial reviewer with `review: { reviewer, reviewedAt, notes }`.

---

## 💡 Reporting Issues

- Found a lesson error, typo, or unnatural phrase? [Submit a Lesson Feedback Issue](https://github.com/OpenLang-org/OpenLang/issues/new?template=lesson-feedback.yml) or click **Report issue** during lesson practice.
- Proposing new units or topics? [Submit a Course Content Proposal](https://github.com/OpenLang-org/OpenLang/issues/new?template=course-content-proposal.md).
- Software bug or feature request? Open an issue on GitHub with reproduction steps and environment details.

---

## ⚖️ Licensing

- Code: [AGPL-3.0](LICENSE)
- Course Content: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

