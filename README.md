# HRMonitor

Real-time heart rhythm monitor for the Polar H10 and Polar Verity Sense. It shows live heart rate, the ECG trace, the time between beats and heart rate variability (RMSSD and SDNN over the last minute), and can be installed as an app (PWA). The interface is in Polish and English.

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

## Quick start

With the Node.js version from `.node-version`:

```sh
npm ci
npm start
```

Then open http://localhost:4200.

## Documentation

| Document                                        | Content                                                    |
| ----------------------------------------------- | ---------------------------------------------------------- |
| [User guide](docs/user-guide.md)                | Using the app, pairing, recording and troubleshooting      |
| [Instrukcja użytkownika](docs/user-guide.pl.md) | The user guide in Polish                                   |
| [Architecture](docs/architecture.md)            | Structure, data flow, states and design decisions          |
| [Sensors](docs/sensors.md)                      | Bluetooth protocol, reconnecting, pairing, adding a sensor |
| [Recorded data](docs/data.md)                   | Storage and the CSV file format                            |
| [Development](docs/development.md)              | Commands, conventions, tests, CI and hosting               |
