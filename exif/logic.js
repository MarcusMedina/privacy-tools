// Lossless metadata removal: metadata blocks are cut out, pixels are never re-encoded.
const ascii = (b, start, len) => String.fromCharCode(...b.subarray(start, start + len));
const concat = parts => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const u32 = (b, at, little) => new DataView(b.buffer, b.byteOffset + at, 4).getUint32(0, little);
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const PNG_METADATA = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

export function detectType(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length > 8 && PNG_SIGNATURE.every((v, i) => b[i] === v)) return 'png';
  if (b.length > 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp';
  return null;
}

/** Reads a TIFF/EXIF block. Returns human-relevant fields only; never throws on bad data. */
export function readExif(tiff) {
  const info = { gps: false, orientation: 1, fields: {} };
  try {
    const little = ascii(tiff, 0, 2) === 'II';
    const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
    const names = { 0x010f: 'Make', 0x0110: 'Model', 0x0131: 'Software', 0x0132: 'DateTime', 0x013b: 'Artist', 0x8298: 'Copyright' };
    const ifd = view.getUint32(4, little);
    const count = view.getUint16(ifd, little);
    for (let i = 0; i < count; i++) {
      const at = ifd + 2 + i * 12;
      const tag = view.getUint16(at, little);
      if (tag === 0x8825) info.gps = true;
      if (tag === 0x0112) info.orientation = view.getUint16(at + 8, little);
      if (names[tag] && view.getUint16(at + 2, little) === 2) {
        const len = view.getUint32(at + 4, little);
        const off = len > 4 ? view.getUint32(at + 8, little) : at + 8;
        const text = ascii(tiff, off, Math.min(len, 200)).replace(/\0.*$/s, '').trim();
        if (text) info.fields[names[tag]] = text;
      }
    }
  } catch { /* truncated or malformed EXIF: the block is removed anyway */ }
  return info;
}

function orientationSegment(value) {
  // Minimal APP1 holding only the orientation, so photos do not end up sideways.
  return new Uint8Array([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0,
    0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0, 0, 0, 0, 0]);
}

function cleanJpeg(b) {
  const kept = [];
  const report = { removed: [], exif: null };
  let at = 2;
  while (at < b.length) {
    if (b[at] !== 0xff) throw new Error('corrupt');
    const marker = b[at + 1];
    if (marker === 0xff) { at++; continue; }
    if (marker === 0xd9) break;
    const length = (b[at + 2] << 8) | b[at + 3];
    let end = at + 2 + length;
    if (length < 2 || end > b.length) throw new Error('corrupt');
    const head = ascii(b, at + 4, 12);
    const isExif = marker === 0xe1 && head.startsWith('Exif\0\0');
    const isApp = marker >= 0xe0 && marker <= 0xef;
    const keepApp = marker === 0xe0 && head.startsWith('JFIF\0') || marker === 0xe2 && head.startsWith('ICC_PROFILE') || marker === 0xee;
    if (isExif) report.exif ??= readExif(b.subarray(at + 10, end));
    if (marker === 0xfe) report.removed.push('Comment');
    else if (isApp && !keepApp) report.removed.push(isExif ? 'EXIF' : marker === 0xe1 ? 'XMP' : marker === 0xed ? 'IPTC' : `APP${marker - 0xe0}`);
    else {
      if (marker === 0xda) {
        // Skip entropy-coded data up to the next real marker.
        while (end + 1 < b.length && !(b[end] === 0xff && b[end + 1] !== 0 && (b[end + 1] < 0xd0 || b[end + 1] > 0xd7))) end++;
        if (end + 1 >= b.length) end = b.length;
      }
      kept.push(b.subarray(at, end));
    }
    at = end;
  }
  if (at + 2 < b.length) report.removed.push('Trailing data');
  const o = report.exif?.orientation;
  if (o > 1 && o <= 8) kept.unshift(orientationSegment(o));
  return { bytes: concat([b.subarray(0, 2), ...kept, new Uint8Array([0xff, 0xd9])]), ...report };
}

function cleanPng(b) {
  const kept = [b.subarray(0, 8)];
  const report = { removed: [], exif: null };
  let at = 8, ended = false;
  while (!ended && at + 12 <= b.length) {
    const end = at + 12 + u32(b, at, false);
    const type = ascii(b, at + 4, 4);
    if (end > b.length) throw new Error('corrupt');
    if (type === 'eXIf') report.exif = readExif(b.subarray(at + 8, end - 4));
    if (PNG_METADATA.has(type)) report.removed.push(type);
    else kept.push(b.subarray(at, end));
    ended = type === 'IEND';
    at = end;
  }
  if (!ended) throw new Error('corrupt');
  if (at < b.length) report.removed.push('Trailing data');
  return { bytes: concat(kept), ...report };
}

function cleanWebp(b) {
  const kept = [];
  const report = { removed: [], exif: null };
  const size = 8 + u32(b, 4, true);
  if (size > b.length) throw new Error('corrupt');
  let at = 12;
  while (at + 8 <= size) {
    const length = u32(b, at + 4, true);
    const end = at + 8 + length + (length & 1);
    const type = ascii(b, at, 4);
    if (at + 8 + length > size) throw new Error('corrupt');
    if (type === 'EXIF') {
      let data = b.subarray(at + 8, at + 8 + length);
      if (ascii(data, 0, 6) === 'Exif\0\0') data = data.subarray(6);
      report.exif = readExif(data);
    }
    if (type === 'EXIF' || type === 'XMP ') report.removed.push(type.trim());
    else {
      const chunk = b.slice(at, Math.min(end, size));
      if (type === 'VP8X') chunk[8] &= ~0x0c;
      kept.push(chunk);
    }
    at = end;
  }
  if (size < b.length) report.removed.push('Trailing data');
  const bytes = concat([b.slice(0, 12), ...kept]);
  new DataView(bytes.buffer).setUint32(4, bytes.length - 8, true);
  return { bytes, ...report };
}

export function clean(bytes) {
  const type = detectType(bytes);
  if (!type) throw new Error('unsupported');
  return { type, ...({ jpeg: cleanJpeg, png: cleanPng, webp: cleanWebp })[type](bytes) };
}
