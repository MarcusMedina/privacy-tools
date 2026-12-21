import { initPage, $, rows } from '../shared/app.js';
import { clean } from './logic.js';

const MAX_BYTES = 50 * 1024 * 1024;
const strings = {
  en: { title: 'Photo metadata remover', lead: 'Remove GPS position, camera details and other metadata. Your photo never leaves the browser.', choose: 'Choose a photo (JPEG, PNG or WebP, max 50 MB)', download: 'Download clean photo', gps: 'GPS position', yes: 'Yes, removed', no: 'None found', removed: 'Removed blocks', nothing: 'No metadata found', toobig: 'The file is larger than 50 MB.', unsupported: 'Only JPEG, PNG and WebP are supported.', corrupt: 'The file could not be read.', note: 'Pixels are not re-encoded. Things visible in the picture, and the file name, are not changed.' },
  sv: { title: 'Metadatarensare för foton', lead: 'Ta bort GPS-position, kamerauppgifter och annan metadata. Fotot lämnar aldrig webbläsaren.', choose: 'Välj ett foto (JPEG, PNG eller WebP, max 50 MB)', download: 'Ladda ner rensat foto', gps: 'GPS-position', yes: 'Ja, borttagen', no: 'Ingen hittades', removed: 'Borttagna block', nothing: 'Ingen metadata hittades', toobig: 'Filen är större än 50 MB.', unsupported: 'Endast JPEG, PNG och WebP stöds.', corrupt: 'Filen kunde inte läsas.', note: 'Bildpunkterna kodas inte om. Det som syns i bilden, och filnamnet, ändras inte.' }
};
let result = null, errorKey = '', url = '';
const { t } = initPage(strings, render);

function render() {
  $('error').textContent = errorKey ? t(errorKey) : '';
  $('result').hidden = !result;
  if (!result) return;
  rows($('report'), [
    [t('gps'), t(result.exif?.gps ? 'yes' : 'no')],
    ...Object.entries(result.exif?.fields ?? {}),
    [t('removed'), result.removed.length ? [...new Set(result.removed)].join(', ') : t('nothing')]
  ]);
}

$('file').addEventListener('change', async () => {
  const file = $('file').files[0];
  result = null;
  errorKey = '';
  URL.revokeObjectURL(url);
  if (file && file.size > MAX_BYTES) errorKey = 'toobig';
  else if (file) {
    try {
      result = clean(new Uint8Array(await file.arrayBuffer()));
      url = URL.createObjectURL(new Blob([result.bytes], { type: `image/${result.type}` }));
      $('download').href = url;
      $('download').download = `clean-${file.name}`;
    } catch (e) {
      errorKey = e.message === 'unsupported' ? 'unsupported' : 'corrupt';
    }
  }
  render();
});
