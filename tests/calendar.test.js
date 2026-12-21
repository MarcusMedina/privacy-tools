import test from 'node:test';
import assert from 'node:assert/strict';
import { span, toIcs, fold, googleUrl } from '../calendar/logic.js';

process.env.TZ = 'Europe/Stockholm';
const event = { title: 'Möte; a, b', info: 'rad1\nrad2', startDate: '2026-12-22', startTime: '10:00', endDate: '2026-12-22', endTime: '11:30' };

test('local time becomes UTC, text is escaped, lines end in CRLF', () => {
  const ics = toIcs(event, new Date(0), 'x');
  assert.match(ics, /DTSTART:20261222T090000Z\r\nDTEND:20261222T103000Z\r\n/);
  assert.ok(ics.includes('SUMMARY:Möte\\; a\\, b\r\n'));
  assert.ok(ics.includes('DESCRIPTION:rad1\\nrad2\r\n'));
  assert.doesNotMatch(ics, /LOCATION/);
});

test('all-day end is exclusive', () => {
  assert.deepEqual(span({ allDay: true, startDate: '2026-12-31' }), { start: '20261231', end: '20270101' });
});

test('long lines fold at 75 octets', () => {
  for (const line of fold('å'.repeat(100)).split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
});

test('invalid events throw', () => {
  assert.throws(() => span({ ...event, endTime: '09:00' }), /order/);
  assert.throws(() => span({}), /start/);
  assert.throws(() => toIcs({ ...event, title: ' ' }), /title/);
});

test('Google link carries the same times', () => {
  assert.equal(new URL(googleUrl(event)).searchParams.get('dates'), '20261222T090000Z/20261222T103000Z');
});
