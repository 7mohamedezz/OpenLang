import { CEFR_LEVELS, Course, Exercise, GrammarPoint, Lesson, VocabEntry } from './types';

export interface ValidationReport {
  errors: string[];
  warnings: string[];
}

export function validateCourse(course: Course): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenLevels = new Set<string>();
  const seenLessonIds = new Set<string>();

  if (!course.language?.trim()) errors.push('course.language is required');

  for (const level of course.levels) {
    const levelAt = `level ${level.level}`;
    if (!CEFR_LEVELS.includes(level.level)) errors.push(`${levelAt}: unknown CEFR level`);
    if (seenLevels.has(level.level)) errors.push(`${levelAt}: duplicate level`);
    seenLevels.add(level.level);
    if (!level.name?.trim()) errors.push(`${levelAt}: missing name`);
    if (!level.summary?.trim()) errors.push(`${levelAt}: missing summary`);
    if (level.units.length < 3) errors.push(`${levelAt}: needs at least 3 units`);

    let expectedUnit = 1;
    const lessonTitles = new Set<string>();
    for (const unit of level.units) {
      const unitAt = `${levelAt} / unit ${unit.unitNumber}`;
      if (unit.lessons.length < 15) errors.push(`${unitAt}: needs at least 15 lessons`);
      if (unit.unitNumber !== expectedUnit) errors.push(`${unitAt}: expected unit number ${expectedUnit}`);
      expectedUnit += 1;
      if (!unit.id.startsWith(`${course.language}-`)) errors.push(`${unitAt}: id "${unit.id}" must start with "${course.language}-"`);
      if (!unit.title?.trim()) errors.push(`${unitAt}: missing title`);

      let expectedOrder = 1;
      for (const lesson of unit.lessons) {
        const lessonAt = `${unitAt} / lesson ${lesson.id}`;
        if (lessonTitles.has(lesson.title)) errors.push(`${lessonAt}: duplicate lesson title "${lesson.title}" in level`);
        lessonTitles.add(lesson.title);
        validateLesson(course, level.level, unit.unitNumber, lesson, expectedOrder, lessonAt, seenLessonIds, errors, warnings);
        expectedOrder += 1;
      }
    }
  }

  return { errors, warnings };
}

function validateLesson(
  course: Course,
  level: string,
  unitNumber: number,
  lesson: Lesson,
  expectedOrder: number,
  lessonAt: string,
  seenLessonIds: Set<string>,
  errors: string[],
  warnings: string[]
): void {
  if (lesson.level !== level) errors.push(`${lessonAt}: level "${lesson.level}" does not match "${level}"`);
  if (lesson.unit !== unitNumber) errors.push(`${lessonAt}: unit ${lesson.unit} does not match ${unitNumber}`);
  if (lesson.order !== expectedOrder) errors.push(`${lessonAt}: expected order ${expectedOrder}`);
  if (!lesson.id.startsWith(`${course.language}-`)) errors.push(`${lessonAt}: id must start with "${course.language}-"`);
  if (seenLessonIds.has(lesson.id)) errors.push(`${lessonAt}: duplicate lesson id`);
  seenLessonIds.add(lesson.id);

  for (const field of ['title', 'description', 'objective'] as const) {
    if (!lesson[field]?.trim()) errors.push(`${lessonAt}: missing ${field}`);
  }
  if (!(lesson.xpReward > 0)) errors.push(`${lessonAt}: xpReward must be positive`);
  if (lesson.contentStatus === 'reviewed') {
    if (!lesson.review?.reviewer?.trim()) errors.push(`${lessonAt}: reviewed content needs a reviewer`);
    if (!lesson.review?.reviewedAt?.trim() || Number.isNaN(Date.parse(lesson.review.reviewedAt))) errors.push(`${lessonAt}: reviewed content needs a valid reviewedAt date`);
    if (!lesson.review?.notes?.trim()) errors.push(`${lessonAt}: reviewed content needs review notes`);
  }
  if (!lesson.grammarFocus?.trim() && !lesson.grammar?.length) errors.push(`${lessonAt}: needs grammarFocus or grammar[]`);
  if (!lesson.vocabulary?.length) errors.push(`${lessonAt}: needs vocabulary[]`);
  if (!lesson.exercises?.length) errors.push(`${lessonAt}: needs exercises[]`);

  for (const point of lesson.grammar ?? []) validateGrammar(point, lessonAt, errors);
  for (const entry of lesson.vocabulary ?? []) validateVocabulary(entry, lessonAt, errors, warnings);

  const exerciseIds = new Set<string>();
  for (const exercise of lesson.exercises ?? []) {
    if (!exercise.id.startsWith(`${lesson.id}-`)) errors.push(`${lessonAt}: exercise id "${exercise.id}" must start with "${lesson.id}-"`);
    if (exerciseIds.has(exercise.id)) errors.push(`${lessonAt}: duplicate exercise id "${exercise.id}"`);
    exerciseIds.add(exercise.id);
    validateExercise(exercise, lessonAt, errors);
  }
}

function validateGrammar(point: GrammarPoint, lessonAt: string, errors: string[]): void {
  if (!point.id?.trim()) errors.push(`${lessonAt}: grammar point missing id`);
  if (!point.title?.trim()) errors.push(`${lessonAt}: grammar point ${point.id} missing title`);
  if (!point.explanation?.trim()) errors.push(`${lessonAt}: grammar point ${point.id} missing explanation`);
  if (!point.examples?.length) errors.push(`${lessonAt}: grammar point ${point.id} needs at least one example`);
}

function validateVocabulary(entry: VocabEntry, lessonAt: string, errors: string[], warnings: string[]): void {
  if (!entry.id?.trim()) errors.push(`${lessonAt}: vocabulary entry missing id`);
  if (!entry.term?.trim()) errors.push(`${lessonAt}: vocabulary entry ${entry.id} missing term`);
  // English-only packs may omit translations; explanations stay in the target
  // language until a native-language content layer is explicitly authored.
  if (!entry.example?.trim()) warnings.push(`${lessonAt}: vocabulary "${entry.term}" has no example sentence`);
}

function validateExercise(exercise: Exercise, lessonAt: string, errors: string[]): void {
  const at = `${lessonAt} / exercise ${exercise.id}`;
  switch (exercise.type) {
    case 'multiple-choice':
      if (!exercise.prompt?.trim()) errors.push(`${at}: missing prompt`);
      if (!exercise.options?.length) errors.push(`${at}: missing options`);
      if (exercise.answerIndex < 0 || exercise.answerIndex >= exercise.options.length) {
        errors.push(`${at}: answerIndex ${exercise.answerIndex} is outside the options`);
      }
      if (!exercise.explanation?.trim()) errors.push(`${at}: missing explanation`);
      break;
    case 'fill-blank':
      if (!exercise.prompt?.includes('___')) errors.push(`${at}: fill-blank prompt needs a ___ gap`);
      if (!exercise.answers?.length) errors.push(`${at}: missing answers`);
      if (!exercise.explanation?.trim()) errors.push(`${at}: missing explanation`);
      break;
    case 'translate':
      if (!exercise.prompt?.trim()) errors.push(`${at}: missing prompt`);
      if (!exercise.answers?.length) errors.push(`${at}: missing answers`);
      if (!exercise.explanation?.trim()) errors.push(`${at}: missing explanation`);
      break;
    case 'order-words':
      if (!exercise.tokens?.length) errors.push(`${at}: missing tokens`);
      if (!exercise.answer?.trim()) errors.push(`${at}: missing answer`);
      if (exercise.answer && exercise.tokens) {
        const sortedAnswer = exercise.answer.split(/\s+/).sort().join(' ');
        const sortedTokens = exercise.tokens.join(' ').split(/\s+/).sort().join(' ');
        if (sortedAnswer !== sortedTokens) errors.push(`${at}: tokens do not build the answer`);
      }
      if (!exercise.explanation?.trim()) errors.push(`${at}: missing explanation`);
      break;
    case 'match':
      if (!exercise.pairs?.length) errors.push(`${at}: missing pairs`);
      for (const pair of exercise.pairs ?? []) {
        if (!pair.left?.trim() || !pair.right?.trim()) errors.push(`${at}: empty pair`);
      }
      break;
    case 'listen-type':
      if (!exercise.audioText?.trim()) errors.push(`${at}: missing audioText`);
      if (!exercise.answers?.length) errors.push(`${at}: missing answers`);
      if (!exercise.explanation?.trim()) errors.push(`${at}: missing explanation`);
      break;
    case 'speak':
      if (!exercise.targetText?.trim()) errors.push(`${at}: missing targetText`);
      break;
  }
}
