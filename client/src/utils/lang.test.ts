import test from 'node:test';
import assert from 'node:assert/strict';
import { getLangDir, isRtlLang, normalizeLangTag } from './lang.ts';

test('normalizeLangTag accepts and canonicalizes BCP 47 codes', () => {
  assert.equal(normalizeLangTag('en'), 'en');
  assert.equal(normalizeLangTag('ES'), 'es');
  assert.equal(normalizeLangTag('en-us'), 'en-US');
  assert.equal(normalizeLangTag('pt-br'), 'pt-BR');
  assert.equal(normalizeLangTag('zh-hans'), 'zh-Hans');
  assert.equal(normalizeLangTag('zh-hant-tw'), 'zh-Hant-TW');
  assert.equal(normalizeLangTag('es-419'), 'es-419');
  assert.equal(normalizeLangTag('  ar  '), 'ar');
});

test('normalizeLangTag maps legacy display names to BCP 47 codes', () => {
  assert.equal(normalizeLangTag('Spanish'), 'es');
  assert.equal(normalizeLangTag('spanish'), 'es');
  assert.equal(normalizeLangTag('English'), 'en');
  assert.equal(normalizeLangTag('French'), 'fr');
  assert.equal(normalizeLangTag('German'), 'de');
  assert.equal(normalizeLangTag('Arabic'), 'ar');
  assert.equal(normalizeLangTag('Japanese'), 'ja');
  assert.equal(normalizeLangTag('Chinese'), 'zh');
  assert.equal(normalizeLangTag('Turkish'), 'tr');
  assert.equal(normalizeLangTag('Portuguese'), 'pt');
  assert.equal(normalizeLangTag('Italian'), 'it');
  assert.equal(normalizeLangTag('Korean'), 'ko');
  assert.equal(normalizeLangTag('Russian'), 'ru');
  assert.equal(normalizeLangTag('Hindi'), 'hi');
});

test('normalizeLangTag returns undefined for other, empty, or unknown values', () => {
  assert.equal(normalizeLangTag('other'), undefined);
  assert.equal(normalizeLangTag('Other'), undefined);
  assert.equal(normalizeLangTag('  OTHER  '), undefined);
  assert.equal(normalizeLangTag(''), undefined);
  assert.equal(normalizeLangTag('   '), undefined);
  assert.equal(normalizeLangTag(undefined), undefined);
  assert.equal(normalizeLangTag(null), undefined);
  assert.equal(normalizeLangTag('unknown'), undefined);
  assert.equal(normalizeLangTag('not a lang'), undefined);
  assert.equal(normalizeLangTag('123'), undefined);
});

test('isRtlLang and getLangDir detect RTL languages and respect ILanguage.dir', () => {
  assert.equal(isRtlLang('ar'), true);
  assert.equal(isRtlLang('ar-EG'), true);
  assert.equal(isRtlLang('Arabic'), true);
  assert.equal(isRtlLang('he'), true);
  assert.equal(isRtlLang('fa'), true);
  assert.equal(isRtlLang('ur'), true);
  assert.equal(isRtlLang('en'), false);
  assert.equal(isRtlLang('es'), false);
  assert.equal(isRtlLang('other'), false);

  assert.equal(getLangDir('ar'), 'rtl');
  assert.equal(getLangDir('Arabic'), 'rtl');
  assert.equal(getLangDir('es'), 'ltr');
  assert.equal(getLangDir('other'), 'ltr');
  assert.equal(getLangDir(undefined), 'ltr');
  assert.equal(getLangDir({ code: 'ar', dir: 'rtl' }), 'rtl');
  assert.equal(getLangDir({ code: 'en', dir: 'ltr' }), 'ltr');
  assert.equal(getLangDir({ code: 'custom', dir: 'rtl' }), 'rtl');
});
