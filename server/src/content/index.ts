import { CEFR_LEVELS, Course, CEFR, Lesson } from './types';
import { ENGLISH_COURSE } from './english/course';

const COURSES: Record<string, Course> = {
  [ENGLISH_COURSE.language]: ENGLISH_COURSE
};

export function getCourse(language: string): Course | undefined {
  return COURSES[language];
}

export function listCourses(): Course[] {
  return Object.values(COURSES);
}

export function findLesson(course: Course, lessonId: string): Lesson | undefined {
  for (const level of course.levels) {
    for (const unit of level.units) {
      const lesson = unit.lessons.find(item => item.id === lessonId);
      if (lesson) return lesson;
    }
  }
  return undefined;
}

export function lessonIdsForLevel(course: Course, level: CEFR): string[] {
  return course.levels
    .find(item => item.level === level)
    ?.units.flatMap(unit => unit.lessons.map(lesson => lesson.id)) ?? [];
}

export function nextLevel(level: CEFR): CEFR | undefined {
  return CEFR_LEVELS[CEFR_LEVELS.indexOf(level) + 1];
}
