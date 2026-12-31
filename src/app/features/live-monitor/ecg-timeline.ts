import { ecgSampleStepMs } from '../../sensors/polar-h10/ecg-sample-step';
import { EcgFrame } from '../../sensors/polar-h10/polar-measurement-data';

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

const RETENTION_MS = 10_000;
/** Frames arrive about every 0.6 s. Drawing slightly behind keeps the trace moving smoothly. */
const DISPLAY_DELAY_MS = 1_200;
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
    const stepMs = ecgSampleStepMs(frame, this.lastFrameTimeMs);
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

  /** Follows the least delayed frame, and slowly corrects for drift between the two clocks. */
  private updateClockOffset(observedMs: number): void {
    const current = this.clockOffsetMs;
    this.clockOffsetMs =
      current === null || observedMs < current
        ? observedMs
        : current + (observedMs - current) * CLOCK_DRIFT_CORRECTION;
  }
}
