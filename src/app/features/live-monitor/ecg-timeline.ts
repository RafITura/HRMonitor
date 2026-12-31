import { ECG_SAMPLE_RATE_HZ, EcgFrame } from '../../sensors/polar-h10/polar-measurement-data';

export interface EcgSample {
  /** Sensor clock, in milliseconds. */
  readonly timeMs: number;
  readonly microvolts: number;
}

export interface EcgWindow {
  readonly startMs: number;
  readonly durationMs: number;
  readonly samples: readonly EcgSample[];
}

const NOMINAL_STEP_MS = 1000 / ECG_SAMPLE_RATE_HZ;
const RETENTION_MS = 10_000;
/** Frames arrive about every 0.6 s. Drawing slightly behind keeps the trace moving smoothly. */
const DISPLAY_DELAY_MS = 1_200;
/** The sensor clock may differ from nominal by a few percent; more than this is lost data. */
const MAX_EXTRA_SAMPLES = 10;
const CLOCK_DRIFT_CORRECTION = 0.02;

/** Places ECG frames on a continuous time axis and maps the sensor clock to the local clock. */
export class EcgTimeline {
  private samples: readonly EcgSample[] = [];
  private lastFrameTimeMs: number | null = null;
  private clockOffsetMs: number | null = null;

  append(frame: EcgFrame, receivedAtMs: number): void {
    if (this.lastFrameTimeMs !== null && frame.lastSampleTimeMs <= this.lastFrameTimeMs) {
      this.clear(); // The sensor restarted its clock.
    }
    const stepMs = this.sampleStep(frame);
    const lastIndex = frame.microvolts.length - 1;
    const added = frame.microvolts.map((microvolts, index) => ({
      timeMs: frame.lastSampleTimeMs - (lastIndex - index) * stepMs,
      microvolts,
    }));
    const oldestKeptMs = frame.lastSampleTimeMs - RETENTION_MS;
    this.samples = [...this.samples.filter((s) => s.timeMs >= oldestKeptMs), ...added];
    this.lastFrameTimeMs = frame.lastSampleTimeMs;
    this.updateClockOffset(receivedAtMs - frame.lastSampleTimeMs);
  }

  /** The samples to draw at the given local time. */
  windowAt(nowMs: number, durationMs: number): EcgWindow {
    const endMs = nowMs - (this.clockOffsetMs ?? 0) - DISPLAY_DELAY_MS;
    const startMs = endMs - durationMs;
    return {
      startMs,
      durationMs,
      samples: this.samples.filter((s) => s.timeMs >= startMs && s.timeMs <= endMs),
    };
  }

  clear(): void {
    this.samples = [];
    this.lastFrameTimeMs = null;
    this.clockOffsetMs = null;
  }

  private sampleStep(frame: EcgFrame): number {
    if (this.lastFrameTimeMs === null) {
      return NOMINAL_STEP_MS;
    }
    const elapsedMs = frame.lastSampleTimeMs - this.lastFrameTimeMs;
    const extraSamples = elapsedMs / NOMINAL_STEP_MS - frame.microvolts.length;
    return extraSamples > MAX_EXTRA_SAMPLES ? NOMINAL_STEP_MS : elapsedMs / frame.microvolts.length;
  }

  /** Follows the least delayed frame, and slowly corrects for drift between the two clocks. */
  private updateClockOffset(observedMs: number): void {
    const current = this.clockOffsetMs;
    this.clockOffsetMs =
      current === null || observedMs < current
        ? observedMs
        : current + (observedMs - current) * CLOCK_DRIFT_CORRECTION;
  }
}
