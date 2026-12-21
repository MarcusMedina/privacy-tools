import { initPage, $ } from '../shared/app.js';
import { toIcs, googleUrl } from './logic.js';

const strings = {
  en: { title: 'Calendar file generator', lead: 'Make an .ics file or add an event to Google Calendar.', name: 'Title', startDate: 'Start date', startTime: 'Start time', endDate: 'End date', endTime: 'End time', allDay: 'All day', location: 'Location', info: 'Information', save: 'Save .ics file', google: 'Add to Google Calendar', title_missing: 'Enter a title.', order: 'The end must not be before the start.', missing: 'Enter date and time.', note: 'The file is made in your browser. The Google button sends the event details to Google.' },
  sv: { title: 'Kalenderfilsgenerator', lead: 'Skapa en .ics-fil eller lägg in händelsen i Google Kalender.', name: 'Rubrik', startDate: 'Startdatum', startTime: 'Starttid', endDate: 'Slutdatum', endTime: 'Sluttid', allDay: 'Heldag', location: 'Plats', info: 'Information', save: 'Spara .ics-fil', google: 'Lägg in i Google Kalender', title_missing: 'Ange en rubrik.', order: 'Slutet får inte vara före starten.', missing: 'Ange datum och tid.', note: 'Filen skapas i din webbläsare. Google-knappen skickar händelsens uppgifter till Google.' }
};
const { t } = initPage(strings, () => { $('error').textContent = ''; });

const read = () => ({
  title: $('name').value, location: $('location').value, info: $('info').value, allDay: $('allDay').checked,
  startDate: $('startDate').value, startTime: $('startTime').value, endDate: $('endDate').value, endTime: $('endTime').value
});

function guarded(action) {
  $('error').textContent = '';
  const event = read();
  if (!event.title.trim()) { $('error').textContent = t('title_missing'); return; }
  try { action(event); }
  catch (e) { $('error').textContent = t(e.message === 'order' ? 'order' : 'missing'); }
}

$('save').addEventListener('click', () => guarded(event => {
  const url = URL.createObjectURL(new Blob([toIcs(event)], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'event'}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}));
$('google').addEventListener('click', () => guarded(event => { window.open(googleUrl(event), '_blank', 'noopener,noreferrer'); }));
$('allDay').addEventListener('input', () => { for (const id of ['startTime', 'endTime']) $(id).disabled = $('allDay').checked; });
// Choosing a start date fills in the end date, the common case.
$('startDate').addEventListener('input', () => { if (!$('endDate').value || $('endDate').value < $('startDate').value) $('endDate').value = $('startDate').value; });
