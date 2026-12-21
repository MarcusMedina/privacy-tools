import test from 'node:test';
import assert from 'node:assert/strict';
import { randomInt } from '../shared/random.js';
import { generatePassword, passwordEntropy, generatePassphrase, SETS } from '../password/logic.js';
import en from '../password/words-en.js';
import sv from '../password/words-sv.js';

const all = Object.keys(SETS);

test('rejection sampling discards biased values', () => {
  const values = [2 ** 32 - 1, 7];
  assert.equal(randomInt(10, () => values.shift()), 7);
  assert.equal(values.length, 0);
});

test('password has the length and every chosen set', () => {
  for (let i = 0; i < 200; i++) {
    const p = generatePassword({ length: 8, sets: all });
    assert.equal(p.length, 8);
    for (const set of all) assert.ok([...p].some(c => SETS[set].includes(c)), `${set} missing in ${p}`);
  }
});

test('look-alikes can be excluded', () => {
  for (let i = 0; i < 100; i++) assert.doesNotMatch(generatePassword({ length: 128, sets: all, excludeAmbiguous: true }), /[l1IO0]/);
});

test('invalid options throw', () => {
  assert.throws(() => generatePassword({ length: 7, sets: all }), RangeError);
  assert.throws(() => generatePassword({ length: 20, sets: [] }), RangeError);
  assert.throws(() => generatePassphrase(en, 3), RangeError);
});

test('entropy accounts for required sets', () => {
  assert.ok(Math.abs(passwordEntropy({ length: 8, sets: ['digits'] }) - 8 * Math.log2(10)) < 1e-9);
  assert.ok(passwordEntropy({ length: 8, sets: all }) < 8 * Math.log2(all.map(s => SETS[s]).join('').length));
});

test('word lists are unique and ASCII', () => {
  for (const [list, size] of [[en, 2048], [sv, 1024]]) {
    assert.equal(new Set(list).size, size);
    assert.ok(list.every(w => /^[a-z]+$/.test(w)));
  }
});
