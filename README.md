# HRMonitor

Real-time heart rhythm monitor for the Polar H10, running in the browser. It shows live heart rate, the time between beats and the ECG trace.

This first version is a connection test. It will grow into an installable app (PWA).

## Run it

`index.html` is the whole app. It has no build step and no server code.

- **Online:** upload `index.html` to any static host. The address must use `https://`, because Chrome blocks Bluetooth on plain `http://`.
- **On a PC:** open `index.html` in Chrome or Edge.

Chrome on Android and Chrome or Edge on Windows are the target browsers. Safari, including on iPhone, and Firefox do not support Web Bluetooth.

## Test the H10

1. Wet the strap and put it on.
2. Close other apps that may be connected to the H10.
3. Tap **Connect H10** and choose the sensor.
4. Let it run for 10 minutes. The goal is no dropped connections and no missing ECG samples.
5. Tap **Stop** before taking the strap off. If ECG is left running, the H10 can stay on until its battery is empty.

**Copy test report** copies the results and log as text.

## Privacy and safety

Heart data stays in the open page. Nothing is saved or sent anywhere.

This is not a medical device and does not diagnose anything.
