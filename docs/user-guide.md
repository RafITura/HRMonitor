# User guide

[Polska wersja](user-guide.pl.md)

HRMonitor shows your heart rate and heart rhythm live from a Polar H10 or Polar Verity Sense sensor, and records them when you ask it to.

**This is not a medical device.** The app does not diagnose anything. If something worries you, contact a doctor.

## What you need

- **A sensor:** Polar H10 or Polar Verity Sense.
- **A browser:** Chrome on Android, or Chrome or Edge on Windows. Safari, including on iPhone, and Firefox do not support Bluetooth sensors.
- **An `https://` address.** The exception is `http://localhost` while developing the app.

| What you see                 | Polar H10 | Polar Verity Sense                       |
| ---------------------------- | --------- | ---------------------------------------- |
| Heart rate                   | yes       | yes                                      |
| Time between beats           | yes       | yes, at rest                             |
| Variability (RMSSD and SDNN) | yes       | yes, at rest                             |
| ECG                          | yes       | no, because it measures pulse with light |

## Language

The app is in Polish and English. It starts in the language of your browser, or in English if that is neither of them. **Polski** or **English** at the top changes it, also during a measurement. The app remembers your choice.

## Connecting for the first time

### Polar H10

1. Moisten the electrodes on the strap and fasten it firmly around your chest.
2. Open the app and press **Connect sensor**.
3. Choose your `Polar H10` from the list.
4. If the system asks to pair, accept.

If heart rate works but ECG does not, add the H10 in the system Bluetooth settings, or turn off its secure mode in the Polar Flow app. Then stop and connect again.

### Polar Verity Sense

1. Turn the sensor on and use its button to choose the mode with the light next to the heart symbol.
2. Fasten it firmly on your upper arm or forearm.
3. On Windows, pair it with the computer first, as described below.
4. Press **Connect sensor** and choose `Polar Sense`.
5. Sit still. Heart rate appears at once, and the time between beats after about 25 seconds.

### Pairing the Verity Sense with Windows

Without pairing, the sensor may send only heart rate, or disconnect.

1. Stop the measurement and turn off Bluetooth on your phone, so that Polar Flow does not take over the sensor.
2. Open **Settings → Bluetooth & devices → Add device → Bluetooth** and choose `Polar Sense`.
3. If it is not on the list, go to **Settings → Bluetooth & devices → Devices**, change **Bluetooth devices discovery** to **Advanced**, and try again.

You need to do this once on each computer.

## The live screen

- **The status bar** says what is happening and what to do if there is a problem. It also shows the sensor battery level read when connecting.
- **Heart rate** is the number of beats per minute. A dash means that there is no reliable value right now.
- **ECG** (H10 only) shows the last 5 seconds, slightly more than a second late, so that the trace moves smoothly.
- **Time between beats** covers the last minute. Each point is one beat: the higher it is, the longer the pause before it.
- **Heart rate variability** covers the last minute and appears after about 30 beats:
  - **RMSSD** shows how much neighbouring intervals differ.
  - **SDNN** shows how widely the intervals are spread.

Movement and uneven beats raise the variability. Compare only measurements made in similar conditions, for example in the morning, sitting, with the same sensor.

During a measurement the app asks the system to keep the screen on. Do not switch to another app or lock your phone, because the system may then pause the measurement.

## Ending a measurement

**Press Stop before you take the sensor off**, and wait until the app has finished. An H10 with ECG on may otherwise keep working until its battery is empty.

If the app says that the sensor did not confirm the end of the measurement, connect and stop once more.

## Recording

1. Connect the sensor and press **Record**.
2. Press **Finish recording** when you are done. **Stop** also finishes and saves the recording.

Data is saved every 10 seconds. If the browser is closed, you lose the last few seconds at most, and the session is marked as interrupted. A lost connection does not end the recording: the app reconnects and marks the gap in the file.

## Saved sessions

**Saved sessions** leads to the list of recordings. For each one you can choose:

- **Heart rate and intervals (CSV)**: heart rate, time between beats and events.
- **ECG (CSV)**: the whole ECG trace, only for recordings from the H10. One hour is almost half a million rows.
- **Delete**: removes the session for good.

The columns are explained in [Recorded data](data.md#csv-files). They have the same names in both languages.

## Privacy

- Data exists only in this browser on this device. The app has no account or server and sends it nowhere.
- Nothing is saved until you press **Record**.
- Recordings are **not encrypted**. Anyone who uses your browser profile can read them.
- **There is no backup.** Clearing the site data deletes recordings, so export the ones that matter.
- Recordings do not move between devices, browsers or site addresses.

## Installing it as an app

In Chrome on Android, open the menu and choose to add the app to the home screen. On a computer, use the install icon in the address bar. Once loaded, the app also opens without internet.

A new version is downloaded in the background and works after you open the app again.

## When something does not work

| Problem                                      | What to do                                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| The browser does not support sensors         | Use Chrome on Android, or Chrome or Edge on Windows, and an `https://` address.                                                             |
| The sensor is not on the list                | Put on the moistened H10 strap or turn on the Verity Sense. Close Polar Flow and other apps that may be using the sensor.                   |
| Connected, but no heart rate                 | Moisten the strap, or adjust the sensor, and tighten it.                                                                                    |
| The connection keeps dropping                | Move closer, turn off Bluetooth on your phone, and check pairing in the system. If the sensor is already there, remove it and add it again. |
| H10: heart rate without ECG                  | Pair the H10 in the system, or turn off its secure mode in Polar Flow.                                                                      |
| Verity Sense: no time between beats          | Sit still for 30 seconds. If that does not help, pair the sensor and check the text in brackets at the end of the message.                  |
| No RMSSD and SDNN                            | Wait for about 30 beats without movement.                                                                                                   |
| Recording stopped because of a lack of space | Export and delete old sessions.                                                                                                             |

### Text in brackets with the Verity Sense

| Text                     | Meaning                                           | What to do                                                     |
| ------------------------ | ------------------------------------------------- | -------------------------------------------------------------- |
| `status 2` or `status 3` | the sensor does not offer the intervals right now | Turn it off and on. Then, if needed, update it in Polar Flow.  |
| `status 12`              | the sensor is in another mode                     | Choose the mode with the light next to the heart symbol.       |
| `status 13`              | the sensor is on its charger                      | Take it off the charger.                                       |
| `timeout`                | the sensor did not answer                         | Accept pairing, and if that does not help, restart the sensor. |
| other text               | a Bluetooth error in the browser or system        | Check pairing. When you report the problem, include this text. |
