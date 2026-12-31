# HRMonitor

Angular PWA that shows and records heart rate, beat intervals and ECG from Polar H10 and Polar Verity Sense sensors over Web Bluetooth. There is no backend.

Read the document that covers what you are changing:

- [Architecture](docs/architecture.md): layers, main classes, connection states, decisions
- [Sensors](docs/sensors.md): Bluetooth protocol, reconnecting, pairing, adding a sensor
- [Recorded data](docs/data.md): storage and CSV format
- [Development](docs/development.md): commands, conventions, tests, hosting

## Rules

- **Heart data stays on the device.** Do not add a server, analytics, or any request that carries it, and do not log it. Ask before changing this.
- **Always try to stop ECG or PPI before disconnecting on purpose.** An H10 left measuring can drain its battery. If the sensor does not confirm, tell the person.
- **Never show doubtful data as live.** Hide a value when the signal is old, contact is lost or movement disturbed it. Recordings keep the raw data, with its flags.
- **Old recordings must stay readable.** They exist only in people's browsers. New fields are optional, and a new store needs a real database upgrade step.
- **Not a medical device.** No diagnoses or health advice in the app, and keep the notice on both screens.
- **Texts on screen are in Polish and English.** They live only in `src/app/i18n`, and both languages change together. Code, comments, technical documents and all file names are in English. The user guide is in both: `docs/user-guide.pl.md` and `docs/user-guide.md`.

## Code

- `src/app/sensors` knows nothing about screens. Screens reach the sensor only through `PolarConnection`, and storage only through `SessionDatabase`.
- Differences between sensors belong in `polar-model.ts`, and the choice of connection message in `connection-message.ts`.
- Browser APIs come from the tokens in `browser-tokens.ts`, so that tests can replace them.
- Every Bluetooth step after choosing the device has a time limit.
- Standalone `OnPush` components with signals. RxJS is for sensor packets.
- No new runtime dependency, chart or state library without asking.

## Checks

Run before calling a change finished. CI runs the same:

```sh
npm run format:check
npm run lint
npm test -- --watch=false
npm run build
```

- Test sensor behaviour with `FakePolarSensor`, and storage with `fake-indexeddb`.
- Tests cannot prove that a real sensor works. After a change in `src/app/sensors`, say that it needs a check with an H10 and a Verity Sense, and list the steps from `docs/development.md`.
- When behaviour, the CSV format or a message changes, update the matching document and both user guides.
