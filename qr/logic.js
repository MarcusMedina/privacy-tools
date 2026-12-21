import qrcode from './vendor/qrcode.js';

qrcode.stringToBytes = text => Array.from(new TextEncoder().encode(text));

const escapeWifi = s => s.replace(/([\\;,":])/g, '\\$1');

export function wifiText({ ssid, password = '', security = 'WPA', hidden = false }) {
  if (!ssid) throw new RangeError('ssid');
  const open = security === 'nopass';
  return `WIFI:T:${security};S:${escapeWifi(ssid)};${open ? '' : `P:${escapeWifi(password)};`}${hidden ? 'H:true;' : ''};`;
}

/** Boolean matrix for the text. Throws if the text does not fit. */
export function matrix(text, level = 'M') {
  const qr = qrcode(0, level);
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

export function toSvg(m, margin = 4) {
  const size = m.length + margin * 2;
  const path = m.flatMap((row, r) => row.map((dark, c) => dark ? `M${c + margin} ${r + margin}h1v1h-1z` : '')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
