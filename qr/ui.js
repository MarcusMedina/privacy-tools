import { initPage, $ } from '../shared/app.js';
import { matrix, toSvg, wifiText } from './logic.js';

const strings = {
  en: { title: 'QR code generator', lead: 'Static QR codes without tracking links or expiry. Made in your browser.', kind: 'Content', text: 'Text or link', wifi: 'Wi-Fi network', ssid: 'Network name', wifipass: 'Password', security: 'Security', open: 'None', hidden: 'Hidden network', level: 'Error correction', svg: 'Download SVG', png: 'Download PNG', toolong: 'Too much text for a QR code.' },
  sv: { title: 'QR-kodgenerator', lead: 'Statiska QR-koder utan spårningslänkar eller utgångsdatum. Skapas i din webbläsare.', kind: 'Innehåll', text: 'Text eller länk', wifi: 'Wifi-nätverk', ssid: 'Nätverksnamn', wifipass: 'Lösenord', security: 'Säkerhet', open: 'Ingen', hidden: 'Dolt nätverk', level: 'Felkorrigering', svg: 'Ladda ner SVG', png: 'Ladda ner PNG', toolong: 'För mycket text för en QR-kod.' }
};
const { t } = initPage(strings, render);
let current = null;

function render() {
  const wifi = $('kind').value === 'wifi';
  $('text-fields').hidden = wifi;
  $('wifi-fields').hidden = !wifi;
  $('error').textContent = '';
  current = null;
  const content = wifi
    ? $('ssid').value && wifiText({ ssid: $('ssid').value, password: $('wifipass').value, security: $('security').value, hidden: $('hidden').checked })
    : $('content').value;
  try { if (content) current = matrix(content, $('level').value); }
  catch { $('error').textContent = t('toolong'); }
  $('output').hidden = !current;
  if (!current) return;
  const canvas = $('canvas'), margin = 4, scale = 10;
  canvas.width = canvas.height = (current.length + margin * 2) * scale;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#000';
  current.forEach((row, r) => row.forEach((dark, c) => { if (dark) g.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale); }));
}

function download(href, name) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

for (const el of document.querySelectorAll('input, select, textarea')) el.addEventListener('input', render);
$('png').addEventListener('click', () => download($('canvas').toDataURL('image/png'), 'qr.png'));
$('svg').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([toSvg(current)], { type: 'image/svg+xml' }));
  download(url, 'qr.svg');
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
