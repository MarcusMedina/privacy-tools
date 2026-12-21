import { randomInt } from '../shared/random.js';

export const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/'
};
const AMBIGUOUS = /[l1IO0]/g;

function pools(sets, excludeAmbiguous) {
  const chosen = sets.map(name => excludeAmbiguous ? SETS[name].replace(AMBIGUOUS, '') : SETS[name]);
  if (!chosen.length) throw new RangeError('no character set');
  return chosen;
}

export function generatePassword({ length, sets, excludeAmbiguous = false }, source) {
  if (!Number.isInteger(length) || length < 8 || length > 128) throw new RangeError('length');
  const chosen = pools(sets, excludeAmbiguous);
  const alphabet = chosen.join('');
  // Regenerate until every chosen set is present: keeps all valid passwords equally likely.
  for (;;) {
    const password = Array.from({ length }, () => alphabet[randomInt(alphabet.length, source)]).join('');
    if (chosen.every(pool => [...password].some(c => pool.includes(c)))) return password;
  }
}

/** Exact entropy, counting only strings that contain every chosen set (inclusion-exclusion). */
export function passwordEntropy({ length, sets, excludeAmbiguous = false }) {
  const sizes = pools(sets, excludeAmbiguous).map(p => p.length);
  const total = sizes.reduce((a, b) => a + b, 0);
  let fraction = 0;
  for (let mask = 0; mask < 1 << sizes.length; mask++) {
    let missing = 0, sign = 1;
    sizes.forEach((size, i) => { if (mask & (1 << i)) { missing += size; sign = -sign; } });
    fraction += sign * ((total - missing) / total) ** length;
  }
  return length * Math.log2(total) + Math.log2(fraction);
}

export function generatePassphrase(words, count, separator = '-', source) {
  if (!Number.isInteger(count) || count < 4 || count > 10) throw new RangeError('count');
  return Array.from({ length: count }, () => words[randomInt(words.length, source)]).join(separator);
}

export const passphraseEntropy = (words, count) => count * Math.log2(words.length);
