import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { HeartRateMeasurement } from '../../sensors/polar-h10/heart-rate-measurement';
import { ConnectionPhase, PolarH10Connection } from '../../sensors/polar-h10/polar-h10-connection';
import { measureVariability } from './beat-variability';
import { EcgTimeline } from './ecg-timeline';

export interface Beat {
  readonly receivedAtMs: number;
  readonly intervalMs: number;
}

interface TimedMeasurement {
  readonly receivedAtMs: number;
  readonly measurement: HeartRateMeasurement;
}

export type SignalQuality = 'waiting' | 'live' | 'no-contact' | 'stale';

export const BEAT_HISTORY_MS = 60_000;
/** The H10 reports about once a second, so a longer silence means that the signal is lost. */
const STALE_AFTER_MS = 4_000;
const CLOCK_TICK_MS = 500;

/** Turns the raw sensor streams into what the live screen shows. */
@Injectable()
export class LiveSignalStore {
  private readonly connection = inject(PolarH10Connection);
  private readonly latest = signal<TimedMeasurement | null>(null);
  private readonly beatHistory = signal<readonly Beat[]>([]);

  readonly ecg = new EcgTimeline();
  readonly nowMs = toSignal(interval(CLOCK_TICK_MS).pipe(map(() => performance.now())), {
    initialValue: performance.now(),
  });
  readonly beats = this.beatHistory.asReadonly();

  readonly quality = computed<SignalQuality>(() => {
    const latest = this.latest();
    if (!latest) {
      return 'waiting';
    }
    if (this.nowMs() - latest.receivedAtMs > STALE_AFTER_MS) {
      return 'stale';
    }
    const { beatsPerMinute, hasSkinContact } = latest.measurement;
    return beatsPerMinute === 0 || hasSkinContact === false ? 'no-contact' : 'live';
  });

  /** `null` whenever there is no trustworthy current value, so an old one is never shown as live. */
  readonly beatsPerMinute = computed(() =>
    this.quality() === 'live' ? (this.latest()?.measurement.beatsPerMinute ?? null) : null,
  );

  /** `null` until there are enough beats, and whenever the current signal cannot be trusted. */
  readonly variability = computed(() =>
    this.quality() === 'live'
      ? measureVariability(this.beats(), this.nowMs(), BEAT_HISTORY_MS)
      : null,
  );

  constructor() {
    this.connection.heartRate$
      .pipe(takeUntilDestroyed())
      .subscribe((measurement) => this.addMeasurement(measurement, performance.now()));
    this.connection.ecg$
      .pipe(takeUntilDestroyed())
      .subscribe((frame) => this.ecg.append(frame, performance.now()));

    toObservable(this.connection.phase)
      .pipe(takeUntilDestroyed())
      .subscribe((phase) => this.forgetOldData(phase));
  }

  private forgetOldData(phase: ConnectionPhase): void {
    if (phase !== 'connected') {
      this.latest.set(null);
    }
    if (phase === 'idle') {
      this.beatHistory.set([]);
      this.ecg.clear();
    }
  }

  private addMeasurement(measurement: HeartRateMeasurement, receivedAtMs: number): void {
    this.latest.set({ receivedAtMs, measurement });
    const added = toBeats(measurement.beatIntervalsMs, receivedAtMs);
    this.beatHistory.update((beats) => [
      ...beats.filter((beat) => beat.receivedAtMs >= receivedAtMs - BEAT_HISTORY_MS),
      ...added,
    ]);
  }
}

/** The last interval ended now; earlier ones ended one following interval sooner each. */
function toBeats(intervalsMs: readonly number[], receivedAtMs: number): Beat[] {
  return intervalsMs.map((intervalMs, index) => ({
    intervalMs,
    receivedAtMs: receivedAtMs - intervalsMs.slice(index + 1).reduce((sum, ms) => sum + ms, 0),
  }));
}
