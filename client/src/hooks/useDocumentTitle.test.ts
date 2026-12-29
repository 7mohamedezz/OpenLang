import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDocumentTitle } from './useDocumentTitle.ts';

test('formats all standard views with the active language', () => {
  assert.equal(formatDocumentTitle('roadmap', 'English'), 'Roadmap - English | OpenLang');
  assert.equal(formatDocumentTitle('review', 'Spanish'), 'Review - Spanish | OpenLang');
  assert.equal(formatDocumentTitle('chat', 'French'), 'Chat - French | OpenLang');
  assert.equal(formatDocumentTitle('roleplay', 'German'), 'Roleplay - German | OpenLang');
  assert.equal(formatDocumentTitle('characters', 'Japanese'), 'Characters - Japanese | OpenLang');
  assert.equal(formatDocumentTitle('debates', 'Italian'), 'Debates - Italian | OpenLang');
  assert.equal(formatDocumentTitle('call', 'Portuguese'), 'Call - Portuguese | OpenLang');
  assert.equal(formatDocumentTitle('sentence', 'English'), 'Grammar Lab - English | OpenLang');
  assert.equal(formatDocumentTitle('vocab', 'Spanish'), 'Vocabulary - Spanish | OpenLang');
  assert.equal(formatDocumentTitle('mistakes', 'Arabic'), 'Mistakes - Arabic | OpenLang');
  assert.equal(formatDocumentTitle('settings', 'English'), 'Profile - English | OpenLang');
});

test('uses the active lesson title when viewing a lesson', () => {
  assert.equal(
    formatDocumentTitle('lesson', 'French', 'Greetings'),
    'Greetings - French | OpenLang'
  );
  assert.equal(
    formatDocumentTitle('lesson', 'French', '   '),
    'Lesson - French | OpenLang'
  );
  assert.equal(
    formatDocumentTitle('lesson', 'French'),
    'Lesson - French | OpenLang'
  );
});

test('omits language segment if language name is empty', () => {
  assert.equal(formatDocumentTitle('vocab', ''), 'Vocabulary | OpenLang');
  assert.equal(formatDocumentTitle('vocab'), 'Vocabulary | OpenLang');
});
