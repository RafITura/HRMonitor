import { DestroyRef, DOCUMENT, Injectable, inject } from '@angular/core';
import { SCREEN_WAKE_LOCK } from './browser-tokens';

/**
 * Keeps the screen on while enabled. The browser drops the lock whenever the page is hidden,
 * so it is requested again each time the page becomes visible.
 */
@Injectable({ providedIn: 'root' })
export class ScreenWakeLock {
  private readonly wakeLock = inject(SCREEN_WAKE_LOCK);
  private readonly document = inject(DOCUMENT);
  private enabled = false;
  private sentinel: WakeLockSentinel | null = null;

  constructor() {
    const onVisibilityChange = (): void => void this.acquire();
    this.document.addEventListener('visibilitychange', onVisibilityChange);
    inject(DestroyRef).onDestroy(() =>
      this.document.removeEventListener('visibilitychange', onVisibilityChange),
    );
  }

  async enable(): Promise<void> {
    this.enabled = true;
    await this.acquire();
  }

  async disable(): Promise<void> {
    this.enabled = false;
    await this.releaseCurrent();
  }

  private async acquire(): Promise<void> {
    if (!this.enabled || !this.wakeLock || this.document.visibilityState !== 'visible') {
      return;
    }
    try {
      await this.releaseCurrent();
      this.sentinel = await this.wakeLock.request('screen');
      if (!this.enabled) {
        await this.releaseCurrent();
      }
    } catch (error) {
      // The browser may refuse, for example on low battery. Monitoring still works.
      console.warn('Screen wake lock was refused', error);
    }
  }

  private async releaseCurrent(): Promise<void> {
    const current = this.sentinel;
    this.sentinel = null;
    await current?.release();
  }
}
