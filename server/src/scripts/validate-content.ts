import { listCourses } from '../content';
import { validateCourse } from '../content/validate';

let failed = false;

for (const course of listCourses()) {
  const { errors, warnings } = validateCourse(course);
  const lessonCount = course.levels.reduce(
    (total, level) => total + level.units.reduce((sum, unit) => sum + unit.lessons.length, 0),
    0
  );

  console.log(`\n${course.language}: ${course.levels.length} levels, ${lessonCount} lessons`);

  for (const warning of warnings) console.warn(`  warning: ${warning}`);
  for (const error of errors) console.error(`  error:   ${error}`);

  if (errors.length) failed = true;
  if (!errors.length && !warnings.length) console.log('  ok');
}

process.exit(failed ? 1 : 0);
