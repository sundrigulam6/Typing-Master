import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_LANGUAGES } from '../data/seedData.ts';
import { convertPhysicalInput, getTargetKeyInfo } from './keyboardLayouts.ts';

test('every lesson letter in all 12 languages has a keyboard finger mapping', () => {
  for (const language of SEED_LANGUAGES) {
    for (const character of language.letters_pool) {
      const result = getTargetKeyInfo(character, 'qwerty', language.code);
      assert.ok(
        result.matchedCode && result.finger,
        `Missing key/finger mapping for ${language.code}: ${character}`,
      );
    }
  }
});

test('Urdu InPage phonetic base and shifted H keys are mapped correctly', () => {
  assert.equal(convertPhysicalInput('aHh', 'ur'), 'احدھ');
  assert.equal(getTargetKeyInfo('ھ', 'qwerty', 'ur').matchedCode, 'h');
  assert.equal(getTargetKeyInfo('ح', 'qwerty', 'ur').matchedCode, 'h');
});

test('Latin-based Pinyin and Romaji lessons map their letter pools', () => {
  for (const code of ['zh', 'ja']) {
    const language = SEED_LANGUAGES.find((item) => item.code === code);
    assert.ok(language);
    for (const character of language.letters_pool) {
      assert.ok(getTargetKeyInfo(character, 'qwerty', code).finger, `Missing ${code} key: ${character}`);
    }
  }
});
