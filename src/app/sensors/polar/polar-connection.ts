import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subject, Subscription, firstValueFrom, from, fromEvent, map, race, timer } from 'rxjs';
import { delay } from '../../shared/async';
import { WEB_BLUETOOTH } from '../../shared/browser-tokens';
import { ScreenWakeLock } from '../../shared/screen-wake-lock';
import { HeartRateMeasurement } from './heart-rate-measurement';
import { PolarSession } from './polar-session';
import { StreamFailure, toStreamFailure } from './stream-failure';
import {
  EcgFrame,
  PMD_SERVICE,
  PolarStream,
  PulseInterval,
  parseEcgFrame,
  parsePulseIntervals,
} from './polar-measurement-data';
import { POLAR_MODELS, PolarModel, polarModelOf } from './polar-model';

export type ConnectionPhase =
  'unsupported' | 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'stopping';

/** The state of the measurement that runs next to heart rate: ECG or PPI. */
export type StreamStatus = 'off' | 'starting' | 'streaming' | 'unavailable';

/** Why the last attempt or session ended in a way the person should know about. */
export type ConnectionProblem =
  'no-device-chosen' | 'bluetooth-failed' | 'pairing-needed' | 'stream-may-be-running';

const FIRST_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 15_000;
/** Without stream data, a link that ends sooner than this was most likely refused, not lost. */
const STABLE_AFTER_MS = 10_000;
/** Leaves time to answer a pairing prompt before the next attempt. */
const PAIRING_RETRY_DELAY_MS = 5_000;
/**
 * Windows shows its pairing prompt while the browser has already reported a failure, so starting the
 * stream is tried again on the same connection. The limit keeps the prompt from coming back forever.
 */
const STREAM_RETRY_DELAY_MS = 10_000;
const MAX_STREAM_ATTEMPTS = 6;

/** Owns the connection to a Polar sensor: choosing it, reconnecting after drops, and stopping cleanly. */
@Injectable({ providedIn: 'root' })
export class PolarConnection {
  private readonly bluetooth = inject(WEB_BLUETOOTH);
  private readonly wakeLock = inject(ScreenWakeLock);

  private readonly phaseState = signal<ConnectionPhase>(this.bluetooth ? 'idle' : 'unsupported');
  private readonly modelState = signal<PolarModel | null>(null);
  private readonly streamState = signal<StreamStatus>('off');
  private readonly streamFailureState = signal<StreamFailure | null>(null);
  private readonly batteryState = signal<number | null>(null);
  private readonly problemState = signal<ConnectionProblem | null>(null);
  private readonly heartRateSubject = new Subject<HeartRateMeasurement>();
  private readonly ecgSubject = new Subject<EcgFrame>();
  private readonly pulseIntervalsSubject = new Subject<readonly PulseInterval[]>();

  readonly phase = this.phaseState.asReadonly();
  /** The last chosen sensor. It stays set after stopping. */
  readonly model = this.modelState.asReadonly();
  readonly streamStatus = this.streamState.asReadonly();
  /** Set while the stream is unavailable because starting it failed. */
  readonly streamFailure = this.streamFailureState.asReadonly();
  readonly batteryPercent = this.batteryState.asReadonly();
  readonly problem = this.problemState.asReadonly();
  readonly heartRate$ = this.heartRateSubject.asObservable();
  readonly ecg$ = this.ecgSubject.asObservable();
  readonly pulseIntervals$ = this.pulseIntervalsSubject.asObservable();

  private device: BluetoothDevice | null = null;
  private session: PolarSession | null = null;
  private abort = new AbortController();
  private running: Promise<void> | null = null;
  /** The H10 keeps measuring ECG, and draining its battery, until it is told to stop. */
  private streamMayBeRunning = false;
  private streamAllowed = true;
  /** Stream data proves that the sensor accepts this device, so a later drop is not a refusal. */
  private streamReceived = false;

  constructor() {
    const pageHide = fromEvent(inject(DOCUMENT).defaultView ?? window, 'pagehide').subscribe(() =>
      this.stopStreamBeforeUnload(),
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
    let model: PolarModel;
    try {
      this.device = await this.bluetooth.requestDevice({
        filters: POLAR_MODELS.flatMap(({ bluetoothNamePrefixes }) =>
          bluetoothNamePrefixes.map((namePrefix) => ({ namePrefix })),
        ),
        optionalServices: ['heart_rate', 'battery_service', PMD_SERVICE],
      });
      model = polarModelOf(this.device);
    } catch (error) {
      this.reportChooserError(error);
      this.phaseState.set('idle');
      return;
    }
    this.modelState.set(model);
    this.abort = new AbortController();
    void this.wakeLock.enable();
    this.running = this.keepConnected(this.device, model, this.abort.signal);
    await this.running;
  }

  /** Ends the measurement on the sensor, then disconnects. */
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
    this.problemState.set(this.streamMayBeRunning ? 'stream-may-be-running' : null);
    this.phaseState.set('idle');
  }

  private async keepConnected(
    device: BluetoothDevice,
    model: PolarModel,
    signal: AbortSignal,
  ): Promise<void> {
    let retryDelay = FIRST_RETRY_DELAY_MS;
    let shortLinks = 0;
    this.streamAllowed = true;
    this.streamReceived = false;
    while (!signal.aborted) {
      const linkedForMs = await this.runSession(device, model, signal);
      if (signal.aborted) {
        return;
      }
      if (linkedForMs >= STABLE_AFTER_MS) {
        retryDelay = FIRST_RETRY_DELAY_MS;
        shortLinks = 0;
      } else if (linkedForMs > 0 && !this.streamReceived) {
        shortLinks++;
        if (shortLinks >= model.shortLinksBeforeFallback) {
          retryDelay = Math.max(retryDelay, PAIRING_RETRY_DELAY_MS);
          this.fallBackToHeartRate();
        }
      }
      this.phaseState.set('reconnecting');
      await delay(retryDelay, signal);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
    }
  }

  /**
   * The sensor hangs up on this device, most likely because they are not paired.
   * Chrome on Windows cannot start pairing itself, so asking again would only repeat that.
   */
  private fallBackToHeartRate(): void {
    this.streamAllowed = false;
    this.streamMayBeRunning = false; // The sensor refused, so there is no stream to turn off.
    this.problemState.set('pairing-needed');
  }

  /** Resolves when the connection ends, with how long the Bluetooth link lasted. */
  private async runSession(
    device: BluetoothDevice,
    model: PolarModel,
    signal: AbortSignal,
  ): Promise<number> {
    const subscriptions = new Subscription();
    let linkedAtMs: number | null = null;
    try {
      const session = await PolarSession.open(device);
      linkedAtMs = performance.now();
      this.session = session;
      const heartRate$ = await session.startHeartRate();
      subscriptions.add(
        heartRate$.subscribe((m) => this.heartRateSubject.next(trustedPart(m, model))),
      );
      if (!signal.aborted) {
        this.phaseState.set('connected');
        await this.readBattery(session);
      }
      if (!signal.aborted) {
        await this.startStreamWithRetries(device, session, model.stream, subscriptions, signal);
      }
      await this.waitForEnd(device, session, signal);
    } catch (error) {
      if (!signal.aborted) {
        console.warn('Sensor connection failed, retrying', error);
      }
    } finally {
      if (signal.aborted) {
        await this.stopStream(model.stream);
      }
      subscriptions.unsubscribe();
      this.session = null;
      this.streamState.set('off');
      this.streamFailureState.set(null);
      device.gatt?.disconnect();
    }
    return linkedAtMs === null ? 0 : Math.max(1, performance.now() - linkedAtMs);
  }

  private async readBattery(session: PolarSession): Promise<void> {
    try {
      this.batteryState.set(await session.readBatteryPercent());
    } catch (error) {
      console.warn('Sensor battery level could not be read', error);
    }
  }

  /** Heart rate works without the stream, so a failure here does not end the session. */
  private async startStreamWithRetries(
    device: BluetoothDevice,
    session: PolarSession,
    stream: PolarStream,
    subscriptions: Subscription,
    signal: AbortSignal,
  ): Promise<void> {
    if (!this.streamAllowed) {
      this.streamState.set('unavailable');
      return;
    }
    this.streamState.set('starting');
    for (let attempt = 1; attempt <= MAX_STREAM_ATTEMPTS; attempt++) {
      const failure = await this.startStream(session, stream, subscriptions);
      this.streamFailureState.set(failure);
      this.streamState.set(failure ? 'unavailable' : 'streaming');
      // A status code is the sensor's own decision, which asking again would not change.
      if (!failure || failure.status !== null) {
        return;
      }
      if (await this.hasEndedWithin(STREAM_RETRY_DELAY_MS, device, session, signal)) {
        return;
      }
    }
  }

  private async startStream(
    session: PolarSession,
    stream: PolarStream,
    subscriptions: Subscription,
  ): Promise<StreamFailure | null> {
    const packetSubscription = new Subscription();
    subscriptions.add(packetSubscription);
    try {
      const packets$ = await session.prepareStream();
      packetSubscription.add(packets$.subscribe((packet) => this.receive(packet, stream)));
      this.streamMayBeRunning = true;
      await session.startStream(stream);
      return null;
    } catch (error) {
      packetSubscription.unsubscribe();
      console.warn(`The ${stream} stream could not be started`, error);
      return toStreamFailure(error);
    }
  }

  private receive(packet: DataView, stream: PolarStream): void {
    if (stream === 'ecg') {
      this.forward(parseEcgFrame(packet), this.ecgSubject);
    } else {
      this.forward(parsePulseIntervals(packet), this.pulseIntervalsSubject);
    }
  }

  private forward<T>(data: T | null, subject: Subject<T>): void {
    if (data !== null) {
      this.streamReceived = true;
      subject.next(data);
    }
  }

  private async waitForEnd(
    device: BluetoothDevice,
    session: PolarSession,
    signal: AbortSignal,
  ): Promise<void> {
    if (!session.isConnected || signal.aborted) {
      return;
    }
    await firstValueFrom(
      race(fromEvent(device, 'gattserverdisconnected'), fromEvent(signal, 'abort')),
    );
  }

  private hasEndedWithin(
    milliseconds: number,
    device: BluetoothDevice,
    session: PolarSession,
    signal: AbortSignal,
  ): Promise<boolean> {
    return firstValueFrom(
      race(
        from(this.waitForEnd(device, session, signal)).pipe(map(() => true)),
        timer(milliseconds).pipe(map(() => false)),
      ),
    );
  }

  private async stopStream(stream: PolarStream): Promise<void> {
    if (!this.streamMayBeRunning || !this.session?.isConnected) {
      return;
    }
    try {
      await this.session.stopStream(stream);
      this.streamMayBeRunning = false;
    } catch (error) {
      console.warn(`The sensor did not confirm that ${stream} stopped`, error);
    }
  }

  private stopStreamBeforeUnload(): void {
    const model = this.model();
    if (model) {
      // The page is going away, so this is a best effort that cannot wait for the reply.
      void this.stopStream(model.stream);
    }
  }

  private reportChooserError(error: unknown): void {
    const nothingChosen = error instanceof DOMException && error.name === 'NotFoundError';
    if (!nothingChosen) {
      console.error('Bluetooth device request failed', error);
    }
    this.problemState.set(nothingChosen ? 'no-device-chosen' : 'bluetooth-failed');
  }
}

function trustedPart(measurement: HeartRateMeasurement, model: PolarModel): HeartRateMeasurement {
  return model.heartRateIsRateOnly
    ? { ...measurement, hasSkinContact: null, beatIntervalsMs: [] }
    : measurement;
}
