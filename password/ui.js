import { initPage, $, copyButton } from '../shared/app.js';
import { generatePassword, passwordEntropy, generatePassphrase, passphraseEntropy, SETS } from './logic.js';
import en from './words-en.js';
import sv from './words-sv.js';

const strings = {
  en: { title: 'Password generator', lead: 'Passwords and passphrases made in your browser. Nothing is sent or stored.', mode: 'Type', password: 'Password', passphrase: 'Passphrase', length: 'Length', lower: 'Lowercase', upper: 'Uppercase', digits: 'Digits', symbols: 'Symbols', ambiguous: 'Exclude look-alikes (l 1 I O 0)', words: 'Words', separator: 'Separator', wordlang: 'Word list', new: 'Generate new', bits: 'bits of entropy', noset: 'Choose at least one character type.' },
  sv: { title: 'Lösenordsgenerator', lead: 'Lösenord och lösenfraser skapas i din webbläsare. Inget skickas eller sparas.', mode: 'Typ', password: 'Lösenord', passphrase: 'Lösenfras', length: 'Längd', lower: 'Små bokstäver', upper: 'Stora bokstäver', digits: 'Siffror', symbols: 'Symboler', ambiguous: 'Uteslut lika tecken (l 1 I O 0)', words: 'Antal ord', separator: 'Avgränsare', wordlang: 'Ordlista', new: 'Generera ny', bits: 'bitars entropi', noset: 'Välj minst en teckentyp.' }
};
const { t } = initPage(strings, generate);

function generate() {
  const phrase = $('mode').value === 'passphrase';
  $('pw-options').hidden = phrase;
  $('phrase-options').hidden = !phrase;
  $('length-value').textContent = $('length').value;
  $('count-value').textContent = $('count').value;
  $('error').textContent = '';
  try {
    let bits;
    if (phrase) {
      const list = $('wordlang').value === 'sv' ? sv : en;
      const count = Number($('count').value);
      $('result').textContent = generatePassphrase(list, count, $('separator').value);
      bits = passphraseEntropy(list, count);
    } else {
      const options = { length: Number($('length').value), sets: Object.keys(SETS).filter(k => $(k).checked), excludeAmbiguous: $('ambiguous').checked };
      $('result').textContent = generatePassword(options);
      bits = passwordEntropy(options);
    }
    $('entropy').textContent = `${Math.floor(bits)} ${t('bits')}`;
  } catch {
    $('result').textContent = '';
    $('entropy').textContent = '';
    $('error').textContent = t('noset');
  }
}

for (const el of document.querySelectorAll('input, select')) el.addEventListener('input', generate);
$('new').addEventListener('click', generate);
copyButton($('copy'), () => $('result').textContent, t);
