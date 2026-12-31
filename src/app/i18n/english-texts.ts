import { Texts } from './polish-texts';

export const ENGLISH_TEXTS: Texts = {
  titles: {
    live: 'HRMonitor',
    sessions: 'Saved sessions | HRMonitor',
  },
  live: {
    connect: 'Connect sensor',
    stop: 'Stop',
    battery: (percent) => `Sensor battery: ${percent}%`,
    heartRate: 'Heart rate',
    noData: 'no data',
    beatsPerMinute: 'beats per minute',
    footer:
      'Press Stop before you take the sensor off. Otherwise it may keep using its battery. Data is saved only after you press Record, on this device, and is never sent anywhere. This is not a medical device.',
  },
  ecg: {
    heading: 'ECG, last 5 seconds',
    status: {
      off: 'ECG is off',
      starting: 'Starting ECG',
      streaming: 'Grid: 0.2 s across, 0.5 mV up',
      unavailable: 'ECG is not available',
    },
  },
  beats: {
    heading: 'Time between beats, last minute',
    last: (intervalMs) =>
      `Last interval: ${intervalMs} ms. Scattered points mean an uneven rhythm.`,
    none: 'No data',
  },
  variability: {
    heading: 'Heart rate variability, last minute',
    tooFewBeats: 'Not enough data. The result appears after about 30 beats.',
    explanation:
      'RMSSD shows how much neighbouring intervals differ, and SDNN how widely they are spread. Movement and uneven beats raise the result.',
  },
  connection: {
    unsupported:
      'This browser does not support Bluetooth sensors. Open the app over https in Chrome on Android or Windows.',
    connecting: 'Connecting to the sensor. If your phone asks to pair, accept.',
    reconnecting:
      'No connection to the sensor. Trying to reconnect. Check that no other app is using it.',
    hangsUp: (advice) => `The sensor disconnects right away. ${advice} Trying again.`,
    stopping: 'Stopping. Do not take the sensor off yet.',
    idle: 'Put on the moistened H10 strap or the Verity Sense, then connect the sensor.',
    noDeviceChosen:
      'No sensor chosen. Put on the moistened H10 strap or turn on the Verity Sense, then try again.',
    bluetoothFailed: 'Bluetooth could not be used. Check that it is on and allowed.',
    streamMayBeRunning:
      'The sensor did not confirm that measuring ended. Connect and stop once more before you take it off, because its battery may run down.',
    waiting: 'Connected. Waiting for your heart rate.',
    stale: 'The sensor stopped sending data.',
    noContactStrap: 'The sensor cannot detect your heart rate. Moisten the strap and tighten it.',
    noContactArm:
      'The sensor cannot detect your heart rate. Adjust its position on your arm and tighten it.',
    live: 'Live',
    withoutEcg: (advice) => `Live heart rate, but no ECG. ${advice} Then stop and connect again.`,
    intervalsRefused: (advice) =>
      `Live heart rate, but the sensor refuses to send the time between beats. ${advice} Then stop and connect again.`,
    withoutIntervals: (advice) => `Live heart rate, but no time between beats. ${advice}`,
    intervalsSoon:
      'Live heart rate. The time between beats appears after about 25 seconds without movement.',
    advice: {
      pairStrap:
        'Add the H10 in the system Bluetooth settings and accept pairing, or turn off its secure mode in the Polar Flow app.',
      pairOptical:
        'Pair it in the system Bluetooth settings. If it is already there, remove it and add it again.',
      inCharger: 'Take the sensor off the charger, then stop and connect again.',
      wrongMode:
        'The sensor is in another mode. Switch to the mode with the light next to the heart symbol, then stop and connect again.',
      notSupported:
        'The sensor does not offer it right now. Turn the sensor off and on, and if that does not help, update it in the Polar Flow app.',
      acceptPairing:
        'If the system asks to add the sensor, click the notification and accept pairing. The app keeps trying for a minute. If that does not help, close Polar Flow, turn the sensor off and on, and connect again.',
    },
  },
  recording: {
    start: 'Record',
    finish: 'Finish recording',
    elapsed: (time) => `Recording ${time}`,
    savedSessions: 'Saved sessions',
    problems: {
      'storage-full':
        'Recording stopped because the device ran out of space. Delete old sessions and start again.',
      'storage-failed': 'Recording stopped because the data could not be saved on the device.',
    },
  },
  sessions: {
    heading: 'Saved sessions',
    back: 'Back to measuring',
    loading: 'Loading sessions…',
    loadFailed: 'The sessions saved on this device could not be read.',
    retry: 'Try again',
    empty: 'There are no sessions yet. Connect a sensor and press Record.',
    dateFormat: 'd MMM yyyy, HH:mm',
    active: 'Recording in progress.',
    duration: (time) => `Duration: ${time}`,
    averageHeartRate: (beatsPerMinute) => `Average heart rate: ${beatsPerMinute} bpm`,
    interrupted: 'The recording was interrupted. The last seconds may be missing.',
    actionsFor: (date) => `Session ${date}`,
    exportHeartRate: 'Heart rate and intervals (CSV)',
    exportEcg: 'ECG (CSV)',
    fileSuffixes: { 'heart-rate': 'heart-rate', ecg: 'ecg' },
    delete: 'Delete',
    confirmDelete: 'Delete this session for good? This cannot be undone.',
    problems: {
      'export-failed': 'The file could not be prepared. Try again.',
      'delete-failed': 'The session could not be deleted. Try again.',
    },
    footer:
      'Sessions are kept only in this browser, unencrypted. Clearing the site data deletes them, so export the ones that matter. This is not a medical device.',
  },
};
