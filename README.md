# privacy-tools

Small tools that run entirely in your browser.

- [Password generator](https://marcusmedina.github.io/privacy-tools/password/): Strong passwords and passphrases in English or Swedish.
- [Photo metadata remover](https://marcusmedina.github.io/privacy-tools/exif/): Remove GPS and camera data from photos without uploading them.
- [QR code generator](https://marcusmedina.github.io/privacy-tools/qr/): QR codes for text, links and Wi-Fi, without tracking.
- [Calendar file generator](https://marcusmedina.github.io/privacy-tools/calendar/): Create .ics files or Google Calendar events.

## Development

No build step. Serve the folder (`python3 -m http.server`) and run `npm test`.
Each tool keeps pure logic in `logic.js` and DOM code in `ui.js`.

MIT License.
