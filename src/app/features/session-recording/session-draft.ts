import { HeartRateMeasurement } from '../../sensors/polar-h10/heart-rate-measurement';
import { EcgFrame } from '../../sensors/polar-h10/polar-measurement-data';
import {
  RecordedEcgFrame,
  RecordedEvent,
  RecordedHeartRate,
  SessionUpdate,
} from './recorded-session';

/** Collects the data of one running recording and hands it over in chunks. */
export class SessionDraft {
  private nextIndex = 0;
  private heartRate: RecordedHeartRate[] = [];
  private ecg: RecordedEcgFrame[] = [];
  private events: RecordedEvent[];
  private rateSum = 0;
  private rateCount = 0;
  private hasEcg = false;
  private isConnected = true;

  constructor(
    readonly id: string,
    readonly startedAtMs: number,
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
    const { id, startedAtMs, heartRate, ecg, events, hasEcg } = this;
    this.heartRate = [];
    this.ecg = [];
    this.events = [];
    return {
      session: {
        id,
        startedAtMs,
        endedAtMs,
        lastSavedAtMs: nowMs,
        averageBeatsPerMinute: this.rateCount > 0 ? this.rateSum / this.rateCount : null,
        hasEcg,
      },
      chunk: { sessionId: id, index: this.nextIndex++, heartRate, ecg, events },
    };
  }
}
