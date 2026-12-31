# Recorded data

## Storage

Recordings are kept in the IndexedDB database `hrmonitor`, version 1, unencrypted, separately for each browser and site address. The types are in `src/app/features/session-recording/recorded-session.ts`.

| Store            | Key                  | Content                              |
| ---------------- | -------------------- | ------------------------------------ |
| `sessions`       | `id`                 | one summary per recording            |
| `session-chunks` | `[sessionId, index]` | the data collected between two saves |

**Summary:** `id`, `startedAtMs`, `endedAtMs`, `lastSavedAtMs`, `averageBeatsPerMinute`, `hasEcg`, `modelId`.

- `endedAtMs` is `null` until the recording is finished. If it stays `null`, the list shows the session as interrupted.
- `averageBeatsPerMinute` is the plain average of the received readings, without zeros and readings without skin contact.
- `modelId` is missing in recordings from before the Verity Sense was supported. They count as H10.

**Chunk:** `sessionId`, `index`, `heartRate`, `ecg`, `pulseIntervals`, `events`. `pulseIntervals` is missing in the oldest recordings.

All times are wall clock milliseconds since 1970, except `lastSampleTimeMs` in ECG frames, which is the sensor's own clock.

## Saving

- A recording is saved every 10 seconds, when the page is hidden, and at the end. The summary and the chunk are written in one transaction, so they always agree.
- When saving fails, the recording stops and the screen says why. Data saved before stays available as an interrupted session.
- The app asks the browser for persistent storage, which the browser may refuse. Without it, the browser may delete recordings when space runs low.
- Deleting removes the summary and all chunks, and cannot be undone.

## Changing the format

Recordings exist only on people's devices, so old ones must stay readable:

- A new field must be optional in the type, with a comment on when it is missing, as `modelId` is.
- A new store or index needs a higher `DATABASE_VERSION`. `onupgradeneeded` currently creates both stores without checking the old version, so it must first be made to run only the missing steps.
- Add a test that reads data in the old shape.

## CSV files

Files are UTF-8, separated by commas, with a decimal point. Names contain the local start time: `hrmonitor-2026-12-31-173000-heart-rate.csv` and `hrmonitor-2026-12-31-173000-ecg.csv`. When the app is in Polish, they end with `-tetno.csv` and `-ekg.csv`. The content is the same in both languages.

### Heart rate and intervals (`-heart-rate.csv`)

| Column              | Content                                                                            |
| ------------------- | ---------------------------------------------------------------------------------- |
| `time`              | when the data arrived, UTC, ISO 8601                                               |
| `elapsed_ms`        | the same moment, in milliseconds since the start                                   |
| `event`             | `started`, `connection-lost`, `connection-restored` or `finished`, otherwise empty |
| `beats_per_minute`  | heart rate reported by the sensor                                                  |
| `skin_contact`      | `true`, `false`, or empty when unknown. Always empty for the Verity Sense          |
| `beat_interval_ms`  | time between two beats                                                             |
| `interval_error_ms` | the sensor's own error estimate, Verity Sense only                                 |
| `movement`          | `true` when movement disturbed the interval, Verity Sense only                     |

- **H10:** a reading with several intervals takes several rows, with the same time and heart rate. A reading without intervals takes one row.
- **Verity Sense:** heart rate and intervals are on separate rows. Before analysis, leave out rows where `movement` is `true` or `beat_interval_ms` is 0.
- Several intervals can arrive together, so `time` is not the exact moment of each beat. For the rhythm, use the intervals.

```csv
time,elapsed_ms,event,beats_per_minute,skin_contact,beat_interval_ms,interval_error_ms,movement
2026-12-31T16:30:00.000Z,0,started,,,,,
2026-12-31T16:30:00.800Z,800,,62,true,967.8,,
```

### ECG (`-ecg.csv`)

| Column       | Content                      |
| ------------ | ---------------------------- |
| `elapsed_ms` | milliseconds since the start |
| `microvolts` | voltage                      |

There are about 130 rows per second. Spacing follows the sensor's clock, which is tied to the arrival time of the first frame, so the whole trace may be shifted slightly against the heart rate file. Lost data is a jump in `elapsed_ms`, not empty rows. The first values can be slightly below zero, because that frame was measured just before the recording started.
