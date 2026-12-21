import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, readExif } from '../exif/logic.js';

const str = s => [...Buffer.from(s, 'latin1')];
const seg = (marker, data) => [0xff, marker, (data.length + 2) >> 8, (data.length + 2) & 255, ...data];
// Big-endian TIFF with orientation 6 and a GPS pointer.
const tiff = [...str('MM'), 0, 42, 0, 0, 0, 8, 0, 2,
  1, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0,
  0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 38, 0, 0, 0, 0];

test('JPEG: metadata and trailing data go, scan data and orientation stay', () => {
  const scan = [...seg(0xda, [1, 2]), 0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56];
  const input = new Uint8Array([0xff, 0xd8, ...seg(0xe1, [...str('Exif\0\0'), ...tiff]), ...seg(0xfe, str('SECRET')), ...scan, 0xff, 0xd9, ...str('HIDDEN')]);
  const out = clean(input);
  const text = Buffer.from(out.bytes).toString('latin1');
  assert.doesNotMatch(text, /SECRET|HIDDEN/);
  assert.equal(out.exif.gps, true);
  assert.ok(Buffer.from(out.bytes).includes(Buffer.from(scan)));
  const kept = readExif(out.bytes.subarray(12));
  assert.deepEqual([kept.orientation, kept.gps], [6, false]);
});

const chunk = (type, data) => [0, 0, 0, data.length, ...str(type), ...data, 0, 0, 0, 0];

test('PNG: text chunks are removed', () => {
  const out = clean(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...chunk('IHDR', [1]), ...chunk('tEXt', str('SECRET')), ...chunk('IEND', [])]));
  assert.doesNotMatch(Buffer.from(out.bytes).toString('latin1'), /SECRET/);
  assert.deepEqual(out.removed, ['tEXt']);
});

test('WebP: EXIF and XMP are removed and sizes and flags fixed', () => {
  const riff = (type, data) => [...str(type), data.length, 0, 0, 0, ...data, ...(data.length & 1 ? [0] : [])];
  const body = [...str('WEBP'), ...riff('VP8X', [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ...riff('VP8 ', [1, 2, 3]), ...riff('EXIF', tiff), ...riff('XMP ', str('SECRET'))];
  const out = clean(new Uint8Array([...str('RIFF'), body.length, 0, 0, 0, ...body]));
  assert.deepEqual(out.removed, ['EXIF', 'XMP']);
  assert.equal(out.bytes[20], 0);
  assert.equal(out.bytes[4], out.bytes.length - 8);
});

test('unsupported and corrupt input throw', () => {
  assert.throws(() => clean(new Uint8Array(str('<svg></svg>'))), /unsupported/);
  assert.throws(() => clean(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff])), /corrupt/);
});
