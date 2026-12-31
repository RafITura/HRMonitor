import { InjectionToken } from '@angular/core';

/** `undefined` in browsers without Web Bluetooth, such as Safari and Firefox. */
export const WEB_BLUETOOTH = new InjectionToken<Bluetooth | undefined>('WebBluetooth', {
  providedIn: 'root',
  factory: () => ('bluetooth' in navigator ? navigator.bluetooth : undefined),
});

/** `undefined` in browsers without the Screen Wake Lock API. */
export const SCREEN_WAKE_LOCK = new InjectionToken<WakeLock | undefined>('ScreenWakeLock', {
  providedIn: 'root',
  factory: () => ('wakeLock' in navigator ? navigator.wakeLock : undefined),
});
