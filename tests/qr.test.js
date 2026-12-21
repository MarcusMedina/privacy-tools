import test from 'node:test';
import assert from 'node:assert/strict';
import { matrix, toSvg, wifiText } from '../qr/logic.js';

test('Wi-Fi text escapes special characters', () => {
  assert.equal(wifiText({ ssid: 'a;b', password: 'p\\:q' }), 'WIFI:T:WPA;S:a\\;b;P:p\\\\\\:q;;');
  assert.equal(wifiText({ ssid: 'x', security: 'nopass' }), 'WIFI:T:nopass;S:x;;');
});

test('matrix has a QR size and SVG contains no user text', () => {
  const m = matrix('<script>');
  assert.equal(m.length, 21);
  assert.doesNotMatch(toSvg(m), /script/);
});

test('too long text throws', () => assert.throws(() => matrix('x'.repeat(5000))));
