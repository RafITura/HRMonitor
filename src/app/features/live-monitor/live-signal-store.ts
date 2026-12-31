import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { HeartRateMeasurement } from '../../sensors/polar/heart-rate-measurement';
import { ConnectionPhase, PolarConnection } from '../../sensors/polar/polar-connection';
import { PulseInterval, isReliable } from '../../sensors/polar/polar-measurement-data';
import { measureVariability } from './beat-variability';
import { EcgTimeline } from './ecg-timeline';

export interface Beat {
  readonly receivedAtMs: number;
  readonly intervalMs: number;
  /** Unreliable beats only mark where the rhythm is unknown. They are not shown or measured. */
  readonly isReliable: boolean;
}

type BeatInterval = Omit<Beat, 'receivedAtMs'>;

interface TimedMeasurement {
  readonly receivedAtMs: number;
  readonly measurement: HeartRateMeasurement;
}

export type SignalQuality = 'waiting' | 'live' | 'no-contact' | 'stale';

export const BEAT_HISTORY_MS = 60_000;
const DEFAULT_STALE_AFTER_MS = 4_000;
/** Beat intervals count as recent when one of this many last beats is usable. */
const RECENT_BEATS = 5;
const CLOCK_TICK_MS = 500;

/** Turns the raw sensor streams into what the live screen shows. */
@Injectable()
export class LiveSignalStore {
  private readonly connection = inject(PolarConnection);
  private readonly latest = signal<TimedMeasurement | null>(null);
  private readonly beatHistory = signal<readonly Beat[]>([]);

  readonly ecg = new EcgTimeline();
  readonly nowMs = toSignal(interval(CLOCK_TICK_MS).pipe(map(() => performance.now())), {
    initialValue: performance.now(),
  });
  readonly beats = this.beatHistory.asReadonly();

  readonly hasRecentBeats = computed(() =>
    this.beats()
      .slice(-RECENT_BEATS)
      .some((beat) => beat.isReliable),
  );

  readonly quality = computed<SignalQuality>(() => {
    const latest = this.latest();
    if (!latest) {
      return 'waiting';
    }
    const staleAfterMs = this.connection.model()?.longestHeartRateGapMs ?? DEFAULT_STALE_AFTER_MS;
    if (this.nowMs() - latest.receivedAtMs > staleAfterMs) {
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

    this.connection.pulseIntervals$
      .pipe(takeUntilDestroyed())
      .subscribe((intervals) => this.addBeats(intervals.map(fromPulse), performance.now()));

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
    this.addBeats(
      measurement.beatIntervalsMs.map((intervalMs) => ({ intervalMs, isReliable: true })),
      receivedAtMs,
    );
  }

  private addBeats(intervals: readonly BeatInterval[], receivedAtMs: number): void {
    const added = toBeats(intervals, receivedAtMs);
    this.beatHistory.update((beats) => [
      ...beats.filter((beat) => beat.receivedAtMs >= receivedAtMs - BEAT_HISTORY_MS),
      ...added,
    ]);
  }
}

/** The last interval ended now; earlier ones ended one following interval sooner each. */
function toBeats(intervals: readonly BeatInterval[], receivedAtMs: number): Beat[] {
  return intervals.map((interval, index) => ({
    ...interval,
    receivedAtMs:
      receivedAtMs - intervals.slice(index + 1).reduce((sum, next) => sum + next.intervalMs, 0),
  }));
}

function fromPulse(interval: PulseInterval): BeatInterval {
  return { intervalMs: interval.intervalMs, isReliable: isReliable(interval) };
}
