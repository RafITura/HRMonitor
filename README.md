# HRMonitor

Real-time heart rhythm monitor for the Polar H10 and Polar Verity Sense. It shows live heart rate, the ECG trace, the time between beats and heart rate variability (RMSSD and SDNN over the last minute), and can be installed as an app (PWA). The interface is in Polish.

This is not a medical device and does not diagnose anything. Heart data never leaves the device. It is saved only while you record a session, unencrypted in the browser's own storage (IndexedDB). Clearing the site's data deletes recorded sessions, so export the ones you want to keep.

## Sensors

| Sensor             | Heart rate | Beat intervals                    | ECG |
| ------------------ | ---------- | --------------------------------- | --- |
| Polar H10          | yes        | yes, electrical                   | yes |
| Polar Verity Sense | yes        | yes, from the pulse, at rest only | no  |

The Verity Sense needs about 25 seconds before the first beat intervals, and marks those disturbed by movement. The app leaves these out of the chart and the variability, but keeps them in recordings. Polar explains the [limits of these intervals](https://github.com/polarofficial/polar-ble-sdk/blob/master/documentation/PPIData.md).

On Windows, pair the sensor in the system's Bluetooth settings first. Without pairing, the Verity Sense may send only heart rate or disconnect. If it is missing from "Add device", set "Bluetooth devices discovery" to "Advanced" under Settings > Bluetooth & devices > Devices.

## Browsers

Use Chrome on Android, or Chrome or Edge on Windows. Safari, including on iPhone, and Firefox do not support Web Bluetooth. The page must be served over `https://` (or `localhost`).

## Development

Needs the Node.js version in `.node-version`.

| Command                     | Purpose                              |
| --------------------------- | ------------------------------------ |
| `npm ci`                    | Install dependencies                 |
| `npm start`                 | Run locally on http://localhost:4200 |
| `npm test -- --watch=false` | Run unit tests                       |
| `npm run lint`              | Check the code                       |
| `npm run format:check`      | Check the formatting                 |
| `npm run build`             | Production build                     |

GitHub Actions runs all these checks for every pull request and every push to `main`.

## Hosting

The app is a static site. On Cloudflare Pages, use:

- **Build command:** `npm run build`
- **Output directory:** `dist/hrmonitor/browser`

The Node.js version comes from `.node-version`, and `public/_headers` sets the security headers. Do not add a top-level `404.html`: without it, Cloudflare serves the app for addresses such as `/sesje`.

## Structure

- `src/app/sensors/polar`: Bluetooth connection and packet parsing. It knows nothing about the screen.
- `src/app/features/live-monitor`: the live screen, its state and its charts.
- `src/app/features/session-recording`: records heart rate, beat intervals and, from the H10, ECG to IndexedDB every 10 seconds.
- `src/app/features/sessions`: the list of recorded sessions, with CSV export and deletion.
- `src/app/shared`: browser APIs and helpers used by both.
- `public/h10-test.html`: standalone connection test with a report to copy, served at `/h10-test.html`.

The ECG stream follows Polar's published [measurement format](https://github.com/polarofficial/polar-ble-sdk/blob/master/technical_documentation/online_measurement.pdf). The app must turn ECG off before it disconnects, because the H10 can otherwise [stay on until its battery is empty](https://github.com/polarofficial/polar-ble-sdk/blob/master/documentation/KnownIssues.md).
