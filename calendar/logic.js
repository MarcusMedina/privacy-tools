const pad = n => String(n).padStart(2, '0');
const utcStamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const dayStamp = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;

/** Start and end as iCalendar values. Times are read as local time and written as UTC. */
export function span({ startDate, startTime, endDate, endTime, allDay }) {
  if (!startDate) throw new RangeError('start');
  if (allDay) {
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate || startDate}T00:00:00Z`);
    if (!(end >= start)) throw new RangeError('order');
    end.setUTCDate(end.getUTCDate() + 1); // DTEND is exclusive
    return { start: dayStamp(start), end: dayStamp(end) };
  }
  if (!startTime || !endTime) throw new RangeError('time');
  const start = new Date(`${startDate}T${startTime}`);
  const end = new Date(`${endDate || startDate}T${endTime}`);
  if (!(end >= start)) throw new RangeError('order');
  return { start: utcStamp(start), end: utcStamp(end) };
}

const escapeText = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

/** Folds lines at 75 octets without splitting a UTF-8 character (RFC 5545). */
export function fold(line) {
  const encoder = new TextEncoder();
  let out = '', size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) { out += '\r\n '; size = 1; }
    out += char;
    size += bytes;
  }
  return out;
}

export function toIcs(event, now = new Date(), uid = crypto.randomUUID()) {
  if (!event.title?.trim()) throw new RangeError('title');
  const { start, end } = span(event);
  const type = event.allDay ? ';VALUE=DATE' : '';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MarcusMedina//privacy-tools//EN',
    'BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${utcStamp(now)}`,
    `DTSTART${type}:${start}`, `DTEND${type}:${end}`,
    `SUMMARY:${escapeText(event.title)}`,
    event.location && `LOCATION:${escapeText(event.location)}`,
    event.info && `DESCRIPTION:${escapeText(event.info)}`,
    'END:VEVENT', 'END:VCALENDAR', ''
  ].filter(line => line !== '' && line).map(fold).join('\r\n') + '\r\n';
}

export function googleUrl(event) {
  const { start, end } = span(event);
  const query = new URLSearchParams({ action: 'TEMPLATE', text: event.title ?? '', dates: `${start}/${end}`, details: event.info ?? '', location: event.location ?? '' });
  return `https://calendar.google.com/calendar/render?${query}`;
}
