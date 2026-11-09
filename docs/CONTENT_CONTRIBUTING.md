# Contributing course content

OpenLang course packs are reviewed learning material. A lesson appearing in the roadmap does not mean it is ready to teach.

## Before writing

1. Choose one learner task and write an observable outcome beginning with “I can…”.
2. Check the neighboring lessons so the new lesson reuses known language and introduces only a manageable amount of new material.
3. Keep examples respectful, useful across cultures, and appropriate to the stated learner and dialect.

## Lesson shape

- **Goal:** one practical task the learner can demonstrate.
- **Recall:** briefly retrieve previously learned language.
- **Model:** a short, natural dialogue, message, or listening text.
- **Notice:** explain one useful language pattern in clear terms.
- **Practise:** include a supported recognition or recall activity with a useful explanation.
- **Produce:** ask the learner to create a response in a realistic context.
- **Feedback:** state why an answer works; accept reasonable variants where possible.
- **Review:** make important vocabulary or patterns available for later retrieval.

Use existing `Lesson`, `GrammarPoint`, `VocabEntry`, and `Exercise` types. Keep answer keys on the server. Do not call browser speech recognition a pronunciation score; it only provides a transcript for self-checking.

## Review checklist

- The outcome is observable and matches the activities.
- Instructions are understandable without needing the tutor chat.
- Examples are natural, accurate, and suitable for the stated level.
- Vocabulary has a useful definition and example; translations are checked by a proficient speaker.
- Answer keys are unambiguous or include accepted alternatives; explanations teach the relevant point.
- At least one activity asks the learner to produce language, not only recognize it.
- Audio and speech limitations are described accurately.
- Content has been reviewed by someone other than its author where possible.
- Any unresolved concern or dialect choice is recorded in the pull request.

## Publication status

Lessons default to `draft`. Mark a complete lesson `authored` when its author believes it is ready for review. Set `contentStatus: 'reviewed'` only after the checklist has been completed, and include `review: { reviewer, reviewedAt, notes }` in the lesson data. The validator requires all three fields. A reviewed label indicates editorial review, not proof of learning effectiveness. Learner feedback should be recorded separately and used to revise the content.

## Reporting problems

When reporting a content issue, include the lesson ID, what you expected, what happened, and (if relevant) the suggested correction. Do not include a learner's personal information.
