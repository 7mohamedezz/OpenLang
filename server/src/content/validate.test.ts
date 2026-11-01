import test from 'node:test';
import assert from 'node:assert/strict';
import { listCourses } from '../content';
import { validateCourse } from './validate';
import { Course } from './types';

test('every shipped course passes validation', () => {
  for (const course of listCourses()) {
    const { errors } = validateCourse(course);
    assert.deepEqual(errors, [], `${course.language} has content errors`);
    for (const level of course.levels) {
      assert.equal(level.units.length, 3, `${level.level} should have three units`);
      assert.deepEqual(level.units.map(unit => unit.lessons.length), [15, 15, 15], `${level.level} should have fifteen lessons per unit`);
    }
  }
});

test('the validator reports structural mistakes', () => {
  const broken: Course = {
    language: 'xx',
    levels: [
      {
        level: 'A1',
        name: '',
        badge: '',
        summary: '',
        targetCompetencies: [],
        color: '',
        units: [
          {
            id: 'wrong-unit-id',
            unitNumber: 2,
            title: '',
            theme: '',
            lessons: [
              {
                id: 'lesson-without-prefix',
                level: 'A2',
                unit: 1,
                order: 2,
                title: '',
                description: '',
                objective: '',
                xpReward: 0,
                exercises: [
                  { id: 'bad-exercise', type: 'multiple-choice', prompt: '', options: ['a'], answerIndex: 5, explanation: '' }
                ]
              }
            ]
          }
        ]
      }
    ]
  };

  const { errors } = validateCourse(broken);
  const joined = errors.join('\n');

  assert.match(joined, /must start with "xx-"/);
  assert.match(joined, /expected unit number 1/);
  assert.match(joined, /level "A2" does not match "A1"/);
  assert.match(joined, /xpReward must be positive/);
  assert.match(joined, /answerIndex 5 is outside the options/);
});
