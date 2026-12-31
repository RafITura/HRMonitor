# Sensors

How the app talks to the Polar H10 and the Polar Verity Sense. The code is in `src/app/sensors/polar`.

## Models

`polar-model.ts` holds everything that differs between sensors:

|                                    | Polar H10          | Polar Verity Sense                     |
| ---------------------------------- | ------------------ | -------------------------------------- |
| Bluetooth name starts with         | `Polar H10`        | `Polar Sense`, `Polar Verity Sense`    |
| Second measurement                 | ECG                | PPI (pulse-to-pulse intervals)         |
| Beat intervals come from           | heart rate packets | PPI packets                            |
| Skin contact flag                  | used               | ignored, Polar says it is unreliable   |
| Heart rate is stale after          | 4 s                | 11 s, as it updates every 5 s with PPI |
| Short links before heart rate only | 1                  | 2                                      |

## Bluetooth services

| Service                                | Characteristic                         | Use                       |
| -------------------------------------- | -------------------------------------- | ------------------------- |
| `heart_rate`                           | `heart_rate_measurement`               | heart rate, H10 intervals |
| `battery_service`                      | `battery_level`                        | read once per connection  |
| `fb005c80-02e7-f387-1cad-8acd2d8df0c8` | `fb005c81-02e7-f387-1cad-8acd2d8df0c8` | measurement control point |
|                                        | `fb005c82-02e7-f387-1cad-8acd2d8df0c8` | measurement data          |

The last service is Polar Measurement Data (PMD), described in Polar's [online measurement document](https://github.com/polarofficial/polar-ble-sdk/blob/master/technical_documentation/online_measurement.pdf). Multi-byte numbers are little endian.

## Heart rate packet

The standard Bluetooth format. The first byte holds flags: 16-bit rate (`0x01`), contact detected (`0x02`), contact supported (`0x04`), energy field present (`0x08`), intervals present (`0x10`). Intervals are in units of 1/1024 s and are converted to milliseconds.

## PMD commands

| Command   | Bytes                           |
| --------- | ------------------------------- |
| Start ECG | `02 00 00 01 82 00 01 01 0E 00` |
| Stop ECG  | `03 00`                         |
| Start PPI | `02 03`                         |
| Stop PPI  | `03 03`                         |

ECG is requested at 130 Hz (`82 00`) and 14 bits (`0E 00`). PPI has no settings.

The control point answers `F0`, command, measurement, status. Statuses the app handles:

| Status | Meaning           | What the app does               |
| ------ | ----------------- | ------------------------------- |
| 0      | success           | shows data                      |
| 2, 3   | not available     | suggests a restart or an update |
| 6      | already running   | sends stop, then start again    |
| 12     | wrong sensor mode | suggests the heart rate mode    |
| 13     | in the charger    | asks to take it off the charger |

The advice for 2, 3, 12 and 13 is shown for the Verity Sense. For the H10 the message is always about pairing and secure mode.

## PMD data

Both start with a 10-byte header: measurement type (1 byte), sensor time of the last sample in nanoseconds (8 bytes), frame type (1 byte). Only frame type 0 is accepted. Other frames are ignored.

- **ECG:** 3-byte signed samples in microvolts. The sensor clock differs slightly from 130 Hz, so sample spacing is worked out from the times of two frames (`ecg-sample-step.ts`).
- **PPI:** 6 bytes per interval: heart rate (1), interval in ms (2), error estimate in ms (2), flags (1). Flag `0x01` means movement. An interval is usable when it is above 0 and has no movement flag.

PPI needs about 25 seconds before the first data and works only at rest. See Polar's [notes on PPI](https://github.com/polarofficial/polar-ble-sdk/blob/master/documentation/PPIData.md).

## Connecting and retrying

1. The browser shows its device picker, limited to supported names. It requires a click.
2. The app connects, subscribes to heart rate, reads the battery and then starts ECG or PPI.
3. When the link ends, it reconnects after 1 s. The wait doubles after each short link, up to 15 s, and returns to 1 s after a link of at least 10 s.
4. If starting ECG or PPI fails without a status code, for example because Windows is still asking to pair, it is tried again every 10 s on the same link, 6 times in total. A status code is the sensor's decision, so it is not retried.
5. If the link keeps ending within 10 s and no ECG or PPI has arrived, the app stops asking for them and stays with heart rate until the person connects again.

| Time limit                                     | Value |
| ---------------------------------------------- | ----- |
| Connecting                                     | 20 s  |
| Steps that may show a pairing prompt           | 30 s  |
| Other Bluetooth steps, and answers to commands | 10 s  |

## Stopping

The app always sends the stop command before it disconnects. Polar lists as a [known issue](https://github.com/polarofficial/polar-ble-sdk/blob/master/documentation/KnownIssues.md) that the H10 can otherwise stay on until its battery is empty. If the sensor does not confirm, the app says so. When the page is closed it still tries, but cannot wait for the answer.

## Pairing

- **H10 in secure mode** accepts the ECG command from an unpaired device and then hangs up. Pair it in the system, or turn secure mode off in Polar Flow.
- **Verity Sense on Windows** sent only heart rate until it was paired in the system settings. With pairing, PPI started. This was seen on one sensor and one Windows 11 laptop.
- Chrome on Windows does not start pairing by itself. Windows shows a notification that is easy to miss.

## Adding a sensor

For another Polar sensor that uses ECG or PPI:

1. Add its id to `PolarModelId` and its description to `POLAR_MODELS`.
2. Check `connection-message.ts`, which treats the Verity Sense separately, and the texts in `src/app/i18n` that name the sensors.
3. Cover it in `polar-model.spec.ts` and `polar-connection.spec.ts`, using `FakePolarSensor` with the new name.
4. Update the table above, the README, both user guides and the manifest description.
5. Try it with the real sensor: connecting, losing the link, stopping, recording.

A new kind of measurement also needs commands and a parser in `polar-measurement-data.ts`, an observable in `PolarConnection`, and a place in recordings and CSV. A sensor from another maker that offers only standard heart rate would need a more general connection class, since `PolarConnection` expects PMD.

## Connection test page

`public/h10-test.html`, served at `/h10-test.html`, tests an H10 without the rest of the app and produces a report to copy. Use it to tell a sensor or system problem from an app problem. It does not support the Verity Sense.
