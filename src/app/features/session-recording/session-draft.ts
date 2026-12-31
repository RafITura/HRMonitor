import { HeartRateMeasurement } from '../../sensors/polar/heart-rate-measurement';
import { EcgFrame, PulseInterval } from '../../sensors/polar/polar-measurement-data';
import { PolarModelId } from '../../sensors/polar/polar-model';
import {
  RecordedEcgFrame,
  RecordedEvent,
  RecordedHeartRate,
  RecordedPulseIntervals,
  SessionUpdate,
} from './recorded-session';

/** Collects the data of one running recording and hands it over in chunks. */
export class SessionDraft {
  private nextIndex = 0;
  private heartRate: RecordedHeartRate[] = [];
  private ecg: RecordedEcgFrame[] = [];
  private pulseIntervals: RecordedPulseIntervals[] = [];
  private events: RecordedEvent[];
  private rateSum = 0;
  private rateCount = 0;
  private hasEcg = false;
  private isConnected = true;

  constructor(
    readonly id: string,
    readonly startedAtMs: number,
    private readonly modelId: PolarModelId,
  ) {
    this.events = [{ atMs: startedAtMs, type: 'started' }];
  }

  addHeartRate(measurement: HeartRateMeasurement, receivedAtMs: number): void {
    this.heartRate.push({ receivedAtMs, ...measurement });
    if (measurement.beatsPerMinute > 0 && measurement.hasSkinContact !== false) {
      this.rateSum += measurement.beatsPerMinute;
      this.rateCount++;
    }
  }

  addEcg({ lastSampleTimeMs, microvolts }: EcgFrame, receivedAtMs: number): void {
    this.ecg.push({ receivedAtMs, lastSampleTimeMs, microvolts: Int32Array.from(microvolts) });
    this.hasEcg = true;
  }

  addPulseIntervals(intervals: readonly PulseInterval[], receivedAtMs: number): void {
    this.pulseIntervals.push({ receivedAtMs, intervals });
  }

  setConnected(isConnected: boolean, atMs: number): void {
    if (isConnected !== this.isConnected) {
      this.isConnected = isConnected;
      this.events.push({ atMs, type: isConnected ? 'connection-restored' : 'connection-lost' });
    }
  }

  /** Returns everything collected since the last call. */
  takeUpdate(nowMs: number): SessionUpdate {
    return this.take(nowMs, null);
  }

  finish(nowMs: number): SessionUpdate {
    this.events.push({ atMs: nowMs, type: 'finished' });
    return this.take(nowMs, nowMs);
  }

  private take(nowMs: number, endedAtMs: number | null): SessionUpdate {
    const { id, startedAtMs, modelId, heartRate, ecg, pulseIntervals, events, hasEcg } = this;
    this.heartRate = [];
    this.ecg = [];
    this.pulseIntervals = [];
    this.events = [];
    return {
      session: {
        id,
        startedAtMs,
        endedAtMs,
        lastSavedAtMs: nowMs,
        averageBeatsPerMinute: this.rateCount > 0 ? this.rateSum / this.rateCount : null,
        hasEcg,
        modelId,
      },
      chunk: { sessionId: id, index: this.nextIndex++, heartRate, ecg, pulseIntervals, events },
    };
  }
}
