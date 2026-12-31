import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subject, Subscription, firstValueFrom, fromEvent, race } from 'rxjs';
import { delay } from '../../shared/async';
import { WEB_BLUETOOTH } from '../../shared/browser-tokens';
import { ScreenWakeLock } from '../../shared/screen-wake-lock';
import { HeartRateMeasurement } from './heart-rate-measurement';
import { PolarH10Session } from './polar-h10-session';
import { EcgFrame, PMD_SERVICE } from './polar-measurement-data';

export type ConnectionPhase =
  'unsupported' | 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'stopping';

export type EcgStatus = 'off' | 'starting' | 'streaming' | 'unavailable';

/** Why the last attempt or session ended in a way the person should know about. */
export type ConnectionProblem =
  'no-device-chosen' | 'bluetooth-failed' | 'pairing-needed' | 'ecg-may-be-running';

const DEVICE_NAME_PREFIX = 'Polar H10';
const FIRST_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 15_000;
/** Without ECG data, a link that ends sooner than this was most likely refused, not lost. */
const STABLE_AFTER_MS = 10_000;
/** Leaves time to answer a pairing prompt before the next attempt. */
const PAIRING_RETRY_DELAY_MS = 5_000;

/** Owns the connection to the H10: choosing it, reconnecting after drops, and stopping cleanly. */
@Injectable({ providedIn: 'root' })
export class PolarH10Connection {
  private readonly bluetooth = inject(WEB_BLUETOOTH);
  private readonly wakeLock = inject(ScreenWakeLock);

  private readonly phaseState = signal<ConnectionPhase>(this.bluetooth ? 'idle' : 'unsupported');
  private readonly ecgState = signal<EcgStatus>('off');
  private readonly batteryState = signal<number | null>(null);
  private readonly problemState = signal<ConnectionProblem | null>(null);
  private readonly heartRateSubject = new Subject<HeartRateMeasurement>();
  private readonly ecgSubject = new Subject<EcgFrame>();

  readonly phase = this.phaseState.asReadonly();
  readonly ecgStatus = this.ecgState.asReadonly();
  readonly batteryPercent = this.batteryState.asReadonly();
  readonly problem = this.problemState.asReadonly();
  readonly heartRate$ = this.heartRateSubject.asObservable();
  readonly ecg$ = this.ecgSubject.asObservable();

  private device: BluetoothDevice | null = null;
  private session: PolarH10Session | null = null;
  private abort = new AbortController();
  private running: Promise<void> | null = null;
  /** The H10 keeps measuring ECG, and draining its battery, until it is told to stop. */
  private ecgMayBeRunning = false;
  private ecgAllowed = true;
  /** ECG data proves that the sensor accepts this device, so a later drop is not a refusal. */
  private ecgReceived = false;

  constructor() {
    const pageHide = fromEvent(inject(DOCUMENT).defaultView ?? window, 'pagehide').subscribe(() =>
      this.stopEcgBeforeUnload(),
    );
    inject(DestroyRef).onDestroy(() => pageHide.unsubscribe());
  }

  /** Must be called from a click, because the browser shows its device picker. */
  async connect(): Promise<void> {
    if (!this.bluetooth || this.phase() !== 'idle') {
      return;
    }
    this.problemState.set(null);
    this.phaseState.set('connecting');
    try {
      this.device = await this.bluetooth.requestDevice({
        filters: [{ namePrefix: DEVICE_NAME_PREFIX }],
        optionalServices: ['heart_rate', 'battery_service', PMD_SERVICE],
      });
    } catch (error) {
      this.reportChooserError(error);
      this.phaseState.set('idle');
      return;
    }
    this.abort = new AbortController();
    void this.wakeLock.enable();
    this.running = this.keepConnected(this.device, this.abort.signal);
    await this.running;
  }

  /** Turns ECG off on the sensor, then disconnects. */
  async stop(): Promise<void> {
    if (!this.running || this.phase() === 'stopping') {
      return;
    }
    this.phaseState.set('stopping');
    this.abort.abort();
    if (!this.session) {
      // Cancels a connection attempt that is still in progress.
      this.device?.gatt?.disconnect();
    }
    await this.running;
    this.running = null;
    await this.wakeLock.disable();
    this.batteryState.set(null);
    this.problemState.set(this.ecgMayBeRunning ? 'ecg-may-be-running' : null);
    this.phaseState.set('idle');
  }

  private async keepConnected(device: BluetoothDevice, signal: AbortSignal): Promise<void> {
    let retryDelay = FIRST_RETRY_DELAY_MS;
    this.ecgAllowed = true;
    this.ecgReceived = false;
    while (!signal.aborted) {
      const linkedForMs = await this.runSession(device, signal);
      if (signal.aborted) {
        return;
      }
      if (linkedForMs >= STABLE_AFTER_MS) {
        retryDelay = FIRST_RETRY_DELAY_MS;
      } else if (linkedForMs > 0 && !this.ecgReceived) {
        retryDelay = Math.max(retryDelay, PAIRING_RETRY_DELAY_MS);
        this.fallBackToHeartRate();
      }
      this.phaseState.set('reconnecting');
      await delay(retryDelay, signal);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
    }
  }

  /**
   * In secure mode the H10 accepts the ECG command from an unpaired device and then hangs up.
   * Chrome on Windows cannot start pairing itself, so asking again would only repeat that.
   */
  private fallBackToHeartRate(): void {
    this.ecgAllowed = false;
    this.ecgMayBeRunning = false; // The sensor refused, so there is no stream to turn off.
    this.problemState.set('pairing-needed');
  }

  /** Resolves when the connection ends, with how long the Bluetooth link lasted. */
  private async runSession(device: BluetoothDevice, signal: AbortSignal): Promise<number> {
    const subscriptions = new Subscription();
    let linkedAtMs: number | null = null;
    try {
      const session = await PolarH10Session.open(device);
      linkedAtMs = performance.now();
      this.session = session;
      const heartRate$ = await session.startHeartRate();
      subscriptions.add(heartRate$.subscribe((m) => this.heartRateSubject.next(m)));
      if (!signal.aborted) {
        this.phaseState.set('connected');
        await this.readBattery(session);
      }
      if (!signal.aborted) {
        await this.startEcg(session, subscriptions);
      }
      await this.waitForEnd(device, session, signal);
    } catch (error) {
      if (!signal.aborted) {
        console.warn('H10 connection failed, retrying', error);
      }
    } finally {
      if (signal.aborted) {
        await this.stopEcg();
      }
      subscriptions.unsubscribe();
      this.session = null;
      this.ecgState.set('off');
      device.gatt?.disconnect();
    }
    return linkedAtMs === null ? 0 : Math.max(1, performance.now() - linkedAtMs);
  }

  private async readBattery(session: PolarH10Session): Promise<void> {
    try {
      this.batteryState.set(await session.readBatteryPercent());
    } catch (error) {
      console.warn('H10 battery level could not be read', error);
    }
  }

  /** Heart rate keeps working without ECG, so a failure here does not end the session. */
  private async startEcg(session: PolarH10Session, subscriptions: Subscription): Promise<void> {
    if (!this.ecgAllowed) {
      this.ecgState.set('unavailable');
      return;
    }
    this.ecgState.set('starting');
    try {
      const frames$ = await session.prepareEcg();
      subscriptions.add(
        frames$.subscribe((frame) => {
          this.ecgReceived = true;
          this.ecgSubject.next(frame);
        }),
      );
      this.ecgMayBeRunning = true;
      await session.startEcg();
      this.ecgState.set('streaming');
    } catch (error) {
      console.warn('H10 ECG could not be started', error);
      this.ecgState.set('unavailable');
    }
  }

  private async waitForEnd(
    device: BluetoothDevice,
    session: PolarH10Session,
    signal: AbortSignal,
  ): Promise<void> {
    if (!session.isConnected || signal.aborted) {
      return;
    }
    await firstValueFrom(
      race(fromEvent(device, 'gattserverdisconnected'), fromEvent(signal, 'abort')),
    );
  }

  private async stopEcg(): Promise<void> {
    if (!this.ecgMayBeRunning || !this.session?.isConnected) {
      return;
    }
    try {
      await this.session.stopEcg();
      this.ecgMayBeRunning = false;
    } catch (error) {
      console.warn('H10 did not confirm that ECG stopped', error);
    }
  }

  private stopEcgBeforeUnload(): void {
    // The page is going away, so this is a best effort that cannot wait for the reply.
    void this.stopEcg();
  }

  private reportChooserError(error: unknown): void {
    const nothingChosen = error instanceof DOMException && error.name === 'NotFoundError';
    if (!nothingChosen) {
      console.error('Bluetooth device request failed', error);
    }
    this.problemState.set(nothingChosen ? 'no-device-chosen' : 'bluetooth-failed');
  }
}
