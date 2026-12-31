# Development

## Setup

Use the Node.js version in `.node-version`, then:

```sh
npm ci
npm start
```

The app runs on http://localhost:4200, where Web Bluetooth works without `https`. A phone cannot use the computer's `http://` address, because Web Bluetooth needs a secure page. Use a hosted preview for that.

## Commands

| Command                     | Purpose                                  |
| --------------------------- | ---------------------------------------- |
| `npm start`                 | Development server                       |
| `npm test`                  | Unit tests, running again on changes     |
| `npm test -- --watch=false` | Unit tests, once                         |
| `npm run lint`              | ESLint, including template accessibility |
| `npm run format:check`      | Prettier check of `src`                  |
| `npm run build`             | Production build in `dist/hrmonitor`     |

To format: `npx prettier --write --end-of-line auto src docs README.md`. The option keeps Windows line endings as they are.

## Conventions

- Standalone components with `OnPush`, signals and the `@if`/`@for` syntax. TypeScript is strict and `any` is a lint error.
- Texts on screen are in Polish and English, in `src/app/i18n`. Code, comments, technical documents and all file names are in English. A translation carries its language code, as in `user-guide.pl.md`.
- Screens do not use Bluetooth or IndexedDB directly. They go through `PolarConnection` and `SessionDatabase`.
- Every asynchronous Bluetooth step has a time limit (`withTimeout`).
- Errors are logged and shown in plain words. Never log heart data.

## Texts and languages

To add or change a text, edit `polish-texts.ts` and `english-texts.ts`, and use it in a template as `texts().live.connect`. Texts with values are functions. The build fails when a language lacks a text.

To add a language, create its file with the type `Texts`, then add it to `TEXTS` and `isLanguage` in `language-service.ts`. The switch in `language-switch.ts` offers one other language, so a third one needs a list there.

The page description and `manifest.webmanifest` are static and in Polish only.

## Tests

Tests run in Vitest with jsdom and sit next to the code as `*.spec.ts`.

- **`FakePolarSensor`** replaces the Web Bluetooth objects. It can refuse commands (`nextStatuses`), not answer (`null`), hang up (`hangsUpOnStart`) and fail to connect (`failingConnects`).
- **`fake-indexeddb`** runs the real storage code in memory.
- **`provideLanguage('pl')`** fixes the language, so that tests do not depend on the computer.
- Fake timers cover reconnecting and time limits.

Tests cannot show how a real sensor behaves. After changing `src/app/sensors`, check with an H10 and a Verity Sense:

1. Connect. Heart rate appears, then ECG or intervals.
2. Walk out of range and back. Everything returns by itself.
3. Record a minute, export the CSV files and look inside.
4. Stop. No warning about an unconfirmed end appears.

## Continuous integration

`.github/workflows/ci.yml` runs the formatting check, lint, tests and build for every pull request and every push to `main`. It does not deploy.

## Hosting

The app is a static site and needs no server code. It is not deployed anywhere by this repository. On Cloudflare Pages, connect the GitHub repository and set:

| Setting           | Value                    |
| ----------------- | ------------------------ |
| Production branch | `main`                   |
| Build command     | `npm run build`          |
| Output directory  | `dist/hrmonitor/browser` |

- The Node.js version comes from `.node-version`.
- `public/_headers` sets the security headers and allows Bluetooth and the screen lock only for the app itself.
- Do not add a top-level `404.html`. Without it, Cloudflare serves the app for addresses such as `/sesje`. Another host needs a rule that sends unknown addresses to `index.html`.
- Recordings belong to the site address. After moving to another address, people no longer see their old recordings there.

After deploying, open the site on a phone, connect a sensor, reload `/sesje`, and check that the app can be installed.

## Common problems

| Problem                                       | Cause and solution                                                                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Screen wake lock was refused` in the console | The browser refused to keep the screen on. Measuring still works.                                                                                       |
| `The ppi stream could not be started`         | The line includes the reason. See the statuses in [Sensors](sensors.md#pmd-commands).                                                                   |
| Changes are not visible in a production build | The service worker still serves the old version. Reload once more.                                                                                      |
| A sensor is missing from the browser's list   | It is off, not worn, or connected to another app, often Polar Flow on a phone.                                                                          |
| Git reports a certificate error               | An antivirus may inspect encrypted traffic. On Windows, `git -c http.sslBackend=schannel` uses the system's certificates. Do not turn verification off. |
