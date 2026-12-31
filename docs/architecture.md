# Architecture

HRMonitor is a static Angular app without a backend. It talks to the sensor through Web Bluetooth and stores recordings in IndexedDB.

```mermaid
flowchart LR
  sensor[Polar sensor] -- Bluetooth --> session[PolarSession]
  session --> connection[PolarConnection]
  connection --> store[LiveSignalStore] --> live[Live screen]
  connection --> recorder[SessionRecorder] --> database[SessionDatabase]
  database --> idb[(IndexedDB)]
  database --> list[Sessions screen] --> csv[CSV file]
```

## Layers

| Folder                               | Responsibility                                                      | May depend on                            |
| ------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------- |
| `src/app/sensors/polar`              | Connection, protocol and sensor models. Knows nothing about screens | `shared`                                 |
| `src/app/features/live-monitor`      | Live screen, its state and charts                                   | `sensors`, `shared`, the recording panel |
| `src/app/features/session-recording` | Recording and storage                                               | `sensors`, `shared`                      |
| `src/app/features/sessions`          | List, CSV export and deletion                                       | `session-recording`, `sensors`, `shared` |
| `src/app/shared`                     | Browser APIs and small helpers                                      | nothing in the app                       |
| `src/app/i18n`                       | Texts in both languages, the chosen language and its switch         | `shared`                                 |
| `src/app/testing`                    | `FakePolarSensor` and a fixed language for tests                    | `i18n`, `shared`                         |

Every feature may also use `i18n`. The sensors may not, because they have no texts. These rules are a convention. No lint rule enforces them.

## Main classes

| Class             | Lifetime           | Role                                                                                  |
| ----------------- | ------------------ | ------------------------------------------------------------------------------------- |
| `PolarConnection` | whole app          | Device picker, reconnecting, clean stop. State as signals, sensor data as observables |
| `PolarSession`    | one Bluetooth link | Reads services and sends commands. A new one is created after every drop              |
| `LiveSignalStore` | the live screen    | Keeps the last minute of beats, judges signal quality, computes variability           |
| `EcgTimeline`     | the live screen    | Puts ECG frames on one time axis and maps the sensor clock to the local clock         |
| `SessionRecorder` | whole app          | Runs a recording, so it continues while the sessions screen is open                   |
| `SessionDraft`    | one recording      | Collects data between saves                                                           |
| `SessionDatabase` | whole app          | The only class that uses IndexedDB                                                    |
| `LanguageService` | whole app          | Holds the language and its texts, and remembers the choice in `localStorage`          |
| `SessionExport`   | whole app          | Builds the CSV files                                                                  |

`connection-message.ts` turns the connection state into the text on screen. It is a pure function, so every message can be tested without a sensor.

## Connection states

`PolarConnection.phase`:

```mermaid
stateDiagram-v2
  [*] --> unsupported: no Web Bluetooth
  [*] --> idle
  idle --> connecting: connect()
  connecting --> idle: no device chosen or Bluetooth failed
  connecting --> connected
  connecting --> reconnecting: failed
  connected --> reconnecting: link lost
  reconnecting --> connected
  connecting --> stopping: stop()
  connected --> stopping: stop()
  reconnecting --> stopping: stop()
  stopping --> idle
```

`streamStatus` describes the second measurement, ECG or pulse intervals, separately (`off`, `starting`, `streaming`, `unavailable`), because heart rate works without it. The retry rules are in [Sensors](sensors.md#connecting-and-retrying).

## Decisions

- **No backend.** Heart data is sensitive health data. Keeping it on the device avoids accounts, servers and the duties that come with storing it. The price is no sync and no backup other than CSV.
- **Signals for state, RxJS for sensor data.** State always has a current value. Packets are events that must not be merged or skipped.
- **Unreliable data is hidden, not guessed.** Heart rate disappears when the signal is stale or contact is lost. Disturbed pulse intervals stay out of the chart and the variability, but remain in recordings.
- **Two clocks.** The live screen uses `performance.now()`. Recordings use wall clock time, because `performance.now()` may pause while the device sleeps.
- **Browser APIs come from injection tokens** (`browser-tokens.ts`), so tests replace them, and a missing API is an ordinary `undefined`.
- **Charts are drawn in the app**, without a chart library: ECG on a canvas, beat intervals from percentages computed by `plotBeatIntervals`.
- **The language changes while running.** Angular's own translation makes a separate build for each language, and changing it means loading the page again, which would end a measurement. Here `LanguageService.texts` is a signal, so only the texts change. TypeScript reports a missing translation, because the Polish texts define the type of the others.

## Variability

`measureVariability` uses the reliable beats of the last 60 seconds:

- Intervals outside 300 to 2000 ms are left out as missed or doubled beats.
- Only neighbouring beats are compared. A pause more than 1.5 s longer than the interval explains is treated as lost data.
- RMSSD needs at least 30 differences. Until then no result is shown.
- SDNN is the sample standard deviation of the same intervals.
- Irregular beats are kept on purpose, because hiding them would make the rhythm look steadier than it is. There is no artefact correction, so results can differ from other apps.

## Offline use and updates

The Angular service worker (`ngsw-config.json`) caches the app in production builds, not in development. A new version is downloaded in the background and used the next time the app is loaded. `/h10-test` is excluded, so the standalone test page is not replaced by the app.
