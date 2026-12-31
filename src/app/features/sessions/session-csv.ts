import { ecgSampleStepMs } from '../../sensors/polar/ecg-sample-step';
import {
  RecordedEvent,
  RecordedHeartRate,
  RecordedPulseIntervals,
  SessionChunk,
} from '../session-recording/recorded-session';

const HEART_RATE_HEADER =
  'time,elapsed_ms,event,beats_per_minute,skin_contact,beat_interval_ms,interval_error_ms,movement';
const ECG_HEADER = 'elapsed_ms,microvolts';

interface TimedRow {
  readonly atMs: number;
  readonly row: string;
}

/**
 * One row per beat interval, and one for each reading without intervals and each event. The last
 * two columns are only filled for optical sensors, which measure intervals from the pulse.
 */
export function heartRateCsv(chunks: readonly SessionChunk[], startedAtMs: number): string[] {
  const rows = chunks.flatMap(({ heartRate, pulseIntervals = [], events }) =>
    [
      ...events.map((event) => eventRow(event, startedAtMs)),
      ...heartRate.flatMap((reading) => heartRateRows(reading, startedAtMs)),
      ...pulseIntervals.flatMap((batch) => pulseRows(batch, startedAtMs)),
    ].sort((a, b) => a.atMs - b.atMs),
  );
  return [`${HEART_RATE_HEADER}\n`, ...rows.map(({ row }) => `${row}\n`)];
}

/**
 * One row per sample, returned in parts because an hour has almost half a million of them.
 * Spacing follows the sensor clock. The first frame, and the first one after the sensor restarts
 * its clock, ties that clock to the time of arrival.
 */
export function ecgCsv(chunks: readonly SessionChunk[], startedAtMs: number): string[] {
  const parts = [`${ECG_HEADER}\n`];
  let previousFrameTimeMs: number | null = null;
  let clockOffsetMs = 0;
  for (const frame of chunks.flatMap((chunk) => chunk.ecg)) {
    if (previousFrameTimeMs === null || frame.lastSampleTimeMs <= previousFrameTimeMs) {
      previousFrameTimeMs = null;
      clockOffsetMs = frame.receivedAtMs - startedAtMs - frame.lastSampleTimeMs;
    }
    const stepMs = ecgSampleStepMs(frame, previousFrameTimeMs);
    const lastElapsedMs = frame.lastSampleTimeMs + clockOffsetMs;
    const lastIndex = frame.microvolts.length - 1;
    const rows = Array.from(
      frame.microvolts,
      (microvolts, index) =>
        `${(lastElapsedMs - (lastIndex - index) * stepMs).toFixed(1)},${microvolts}\n`,
    );
    parts.push(rows.join(''));
    previousFrameTimeMs = frame.lastSampleTimeMs;
  }
  return parts;
}

function eventRow({ atMs, type }: RecordedEvent, startedAtMs: number): TimedRow {
  return { atMs, row: `${timeCells(atMs, startedAtMs)},${type},,,,,` };
}

function heartRateRows(reading: RecordedHeartRate, startedAtMs: number): TimedRow[] {
  const { receivedAtMs: atMs, beatsPerMinute, hasSkinContact, beatIntervalsMs } = reading;
  const cells = `${timeCells(atMs, startedAtMs)},,${beatsPerMinute},${hasSkinContact ?? ''}`;
  const intervals =
    beatIntervalsMs.length > 0 ? beatIntervalsMs.map((intervalMs) => intervalMs.toFixed(1)) : [''];
  return intervals.map((interval) => ({ atMs, row: `${cells},${interval},,` }));
}

function pulseRows(batch: RecordedPulseIntervals, startedAtMs: number): TimedRow[] {
  const { receivedAtMs: atMs, intervals } = batch;
  return intervals.map(({ intervalMs, errorEstimateMs, hasMovement }) => ({
    atMs,
    row: `${timeCells(atMs, startedAtMs)},,,,${intervalMs},${errorEstimateMs},${hasMovement}`,
  }));
}

function timeCells(atMs: number, startedAtMs: number): string {
  return `${new Date(atMs).toISOString()},${atMs - startedAtMs}`;
}
