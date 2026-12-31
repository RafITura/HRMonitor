/** All times are wall clock milliseconds, because `performance.now` may pause while asleep. */
export interface RecordedSession {
  readonly id: string;
  readonly startedAtMs: number;
  /** `null` until the recording is finished, so it stays `null` when the page is closed early. */
  readonly endedAtMs: number | null;
  readonly lastSavedAtMs: number;
  readonly averageBeatsPerMinute: number | null;
  readonly hasEcg: boolean;
}

export interface RecordedHeartRate {
  readonly receivedAtMs: number;
  readonly beatsPerMinute: number;
  readonly hasSkinContact: boolean | null;
  readonly beatIntervalsMs: readonly number[];
}

export interface RecordedEcgFrame {
  readonly receivedAtMs: number;
  /** Sensor clock. */
  readonly lastSampleTimeMs: number;
  readonly microvolts: Int32Array;
}

export type RecordedEventType = 'started' | 'connection-lost' | 'connection-restored' | 'finished';

export interface RecordedEvent {
  readonly atMs: number;
  readonly type: RecordedEventType;
}

/** The part of a session that was collected between two saves. */
export interface SessionChunk {
  readonly sessionId: string;
  readonly index: number;
  readonly heartRate: readonly RecordedHeartRate[];
  readonly ecg: readonly RecordedEcgFrame[];
  readonly events: readonly RecordedEvent[];
}

export interface SessionUpdate {
  readonly session: RecordedSession;
  readonly chunk: SessionChunk;
}
