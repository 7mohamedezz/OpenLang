# OpenLang Product Roadmap

## Product direction

OpenLang aims to be a dependable, open-source platform that helps independent learners make measurable progress in a new language. It should be useful without a paid AI account, honest about what its courses cover, and welcoming to learners and contributors.

### Initial focus

- **First course:** English, with a complete and reviewed beginner learning path as the quality benchmark.
- **Initial learner group:** Arabic-speaking adults learning practical English for everyday life and work. This is the working focus for the first course path; validate it with learners before treating it as a permanent product constraint.
- **Learning promise:** learners can practise real communication tasks, get understandable feedback, and revisit material over time.
- **Expansion rule:** add languages and advanced course coverage when the existing path has consistent reviewed content and learner feedback to guide the work.

## Staged plan

### Stage 1 — Define and prove the learning experience

**Goal:** establish one honest, coherent learning path and the standards for improving it.

- Pick the initial learner group and document its goals and constraints.
- Audit the shipped English lessons; distinguish fully developed content from outlines or legacy lessons in the product and documentation.
- Define lesson outcomes as practical “can do” statements.
- Adopt a repeatable lesson structure: goal, recall, model, notice, guided practice, real-world production, feedback, and later review.
- Complete and review one beginner unit as the reference for future content.
- Add a simple content review record: author, reviewer, status, and notes.
- Measure whether learners can complete the promised task; use completion, return use, review participation, and learner feedback as signals.

**Exit criteria:** one beginner unit follows the standard, its stated outcomes can be checked by its activities, learners can complete it without configuring an AI provider, and the docs accurately describe what is available.

### Stage 2 — Make the core course dependable

**Goal:** build a coherent beginner path, not just a large roadmap.

- Complete beginner units in a sensible progression with reviewed listening, reading, writing, speaking, and interaction practice where appropriate.
- Improve feedback so it explains important corrections and supports retries.
- Make review connect vocabulary and patterns across lessons.
- Improve mobile use, accessibility, and behavior when audio or AI features are unavailable.
- Add clear progress summaries and learner data export/delete controls.

**Exit criteria:** a learner can follow a sustained beginner path, see what they can do, and recover or continue without relying on an external AI service.

### Stage 3 — Learn from real learners

**Goal:** use feedback and observed friction to make the course more effective.

- Run small usability and learning sessions with the intended audience.
- Record confusing instructions, bad answer keys, unsuitable translations, and broken audio as actionable content issues.
- Refine lesson pacing, explanations, and review timing from learner evidence.
- Publish a lightweight contribution guide and review workflow for lesson authors.

**Exit criteria:** learner feedback leads to visible course improvements, and new contributors can submit content that maintainers can review consistently.

### Stage 4 — Grow responsibly

**Goal:** expand course depth and language coverage without lowering quality.

- Extend English beyond the beginner path when there is capacity to review the material.
- Add a second target language only with a named maintainer or contributor group and a complete starter path.
- Keep language-specific examples, dialect choices, accessibility, and explanation translations explicit in each course pack.

**Exit criteria:** every advertised course has a clear content status, a maintained learning path, and a way for learners to report problems.

## Core content entities

The existing course, level, unit, lesson, vocabulary, grammar, and exercise structures are a good base. Product development should make these relationships clear and add only the records needed for a trustworthy learning loop:

- **Learner profile:** preferred explanation language, goals, accessibility preferences, and selected course.
- **Course version:** target language, supported learner languages, dialect or variant, maintainer, revision, and publication status.
- **Learning outcome:** observable “can do” statement that activities practise and assessment can check.
- **Activity and rubric:** activity type, prompt, expected response or scoring guidance, feedback rules, and skills practised.
- **Attempt and feedback:** learner response, result, feedback shown, and retry history. A single score should not be treated as proof of proficiency.
- **Review item and schedule:** content item, review history, and next due time.
- **Content review record:** author, reviewer, status, sources or notes, and known limitations.

Do not add infrastructure for every entity before the learner flow needs it. Prioritize outcomes, content quality, attempts, and review.

## Product principles

- Teach communication tasks, not isolated feature checklists.
- Use CEFR as a guide to outcomes across reception, production, interaction, and mediation.
- Make retrieval and later review part of learning; use explanations and feedback, not repetition alone.
- Keep the core course usable without paid AI access; treat AI as optional practice support.
- Be transparent about course completeness, answer limitations, and speech-recognition capabilities.
- Prefer learner progress and useful feedback over streaks, XP, or raw content counts.
- Keep learning data under learner control and make accessibility part of the normal course design.

## Delivery status

### Stage 1 — Completed (Reference Unit Ready)

- Done: selected Arabic-speaking adults learning practical English as the initial working audience; documented a learner feedback kit.
- Done: audited the content source and identified generated lessons as scaffolding.
- Done: added lesson content status; generated and legacy-expanded lessons default to draft, while written lessons are marked authored and remain unavailable until reviewed.
- Done: the roadmap labels draft/authored content and unlocks starting lessons once reviewed.
- Done: all 15 A1 Unit 1 entries now have reviewed lesson content (`contentStatus: 'reviewed'`). Added Arabic vocabulary glosses, Arabic grammar notes, improved multiple-choice distractors, and realistic listen-type answer keys.
- Done: added "Report issue" flow in lesson practice linking directly to GitHub issue templates.
- Remaining: validate the audience and content in direct sessions with learners (Stage 3).

### Stage 2 — In progress (Complete A1 Beginner Path Authored & Reviewed)

- Done: all 3 units of A1 English (45 lessons total) are fully authored and reviewed (`contentStatus: 'reviewed'`).
  - **A1 Unit 1**: Meeting People & Introductions (15 lessons)
  - **A1 Unit 2**: Everyday Needs & Routines (15 lessons)
  - **A1 Unit 3**: Getting Around & City Survival (15 lessons)
- Done: Arabic translations, grammar rules, distractors, audio listen-targets, and interactive exercises provided for all 45 lessons.
- Done: automatic vocabulary enqueuing into SM-2 spaced repetition review upon lesson completion.
- Remaining: learner feedback improvements, broader skill coverage testing, and usability validation sessions.

### Stage 3 — Prepared, awaiting learner sessions

The session plan and questions are ready. Sessions, observation notes, resulting fixes, and the contributor workflow have not been completed.

### Stage 4 — Not started

No second target language should be advertised as a complete course until a maintained, reviewed starter path and clear content status exist.

## Current status and Stage 1 audit

The repository already has a course registry, language-scoped enrollments and progress, a lesson engine, content validation, and vocabulary review. The course and architecture docs also report 270 English lesson entries, but they note that content depth varies and many lessons still use the legacy shape. Therefore the 270 figure describes roadmap entries, not 270 equally complete lessons.

Stage 1 audit (2026-11-10): the original authored A1 source had two lessons in Unit 1 and Unit 2. Generated entries from `structure.ts` were scaffolding, not reviewed course material. A Unit 1 sequence has now been authored, but it needs answer-key refinement, Arabic translation, and independent review. Speech practice only provides a browser transcript for self-checking, not pronunciation assessment.

Audience decision: start with Arabic-speaking adults learning English for everyday life and work. Arabic translations, RTL layout, and examples relevant to this group are important acceptance criteria. Avoid assuming every Arabic-speaking learner shares one dialect, country, or educational background.

Stage 1 will use **A1 Unit 1: Meeting People & Introductions** as the reference unit. It is the natural next step from the existing “First Hellos & Names” lesson. Before treating the unit as complete, make all its lesson entries genuinely authored and reviewed, ensure each activity supports a stated outcome, and label speech feedback accurately. Do not present generated structural scaffolding as finished course material.

### Learner feedback kit

Recruit 3–5 Arabic-speaking adults at different English experience levels for a short, voluntary, observed session. Ask them to complete one lesson without coaching. Do not collect real names or sensitive personal details. Record task success, confusing instructions, wrong or unnatural answer feedback, audio/device problems, and learner-reported confidence. Ask:

1. What did you think this lesson would help you do?
2. Which instruction or explanation was hardest to understand?
3. Could you use the language in a similar real situation now? What still feels difficult?
4. Did any translation, example, or correction feel unnatural or incorrect?
5. What would you change first?

This session is a usability and content check, not evidence of long-term learning gains. Repeat after material revisions and record changes in course review notes.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for implementation details and system status. The current product audience is a working assumption—independent adult learners seeking practical English for everyday life and work—and should be validated with learners during Stage 3.

## Learning framework references

- [Council of Europe CEFR descriptors](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors) — practical descriptors for language activities and competences.
- [CEFR Companion Volume](https://www.coe.int/en/web/common-european-framework-reference-languages/home) — includes interaction, online interaction, mediation, and plurilingual competence.
- [Rice & Tokowicz, review of adult second-language vocabulary training](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/review-of-laboratory-studies-of-adult-second-language-vocabulary-training/18F0A5D1FFC829CE05931B2EEE83124A/share/9612bae4e131a6e3d9d0b0aacac044f5587eb6e0) — discusses retrieval practice, spacing, and semantic elaboration.
