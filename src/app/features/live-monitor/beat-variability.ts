import { Beat } from './live-signal-store';

export interface BeatVariability {
  /** Root mean square of the differences between neighbouring intervals. */
  readonly rmssdMs: number;
  /** Sample standard deviation of the intervals. */
  readonly sdnnMs: number;
}

/** Fewer differences than this give a value that jumps too much to be useful. */
const MIN_DIFFERENCES = 30;
/** Intervals outside this range are most likely missed or doubled beats (30 to 200 bpm). */
const SHORTEST_INTERVAL_MS = 300;
const LONGEST_INTERVAL_MS = 2_000;
/** Beats are timed on arrival, which can be about a second late. More than this is lost data. */
const ARRIVAL_TOLERANCE_MS = 1_500;

/**
 * Measures variability over the last `durationMs`, or returns `null` without enough beats.
 * Irregular beats are kept on purpose, because hiding them would make the rhythm look steadier.
 */
export function measureVariability(
  beats: readonly Beat[],
  nowMs: number,
  durationMs: number,
): BeatVariability | null {
  const recent = beats.filter((beat) => beat.receivedAtMs > nowMs - durationMs);
  const differences = recent
    .slice(1)
    .map((beat, index) => ({ previous: recent[index], beat }))
    .filter(({ previous, beat }) => areNeighbours(previous, beat))
    .map(({ previous, beat }) => beat.intervalMs - previous.intervalMs);
  if (differences.length < MIN_DIFFERENCES) {
    return null;
  }
  const intervals = recent.filter(isPlausible).map((beat) => beat.intervalMs);
  const average = sum(intervals) / intervals.length;
  const squaredDeviations = intervals.map((intervalMs) => (intervalMs - average) ** 2);
  return {
    rmssdMs: Math.sqrt(sum(differences.map((ms) => ms ** 2)) / differences.length),
    sdnnMs: Math.sqrt(sum(squaredDeviations) / (intervals.length - 1)),
  };
}

function areNeighbours(previous: Beat, beat: Beat): boolean {
  const unexplainedMs = beat.receivedAtMs - previous.receivedAtMs - beat.intervalMs;
  return isPlausible(previous) && isPlausible(beat) && unexplainedMs <= ARRIVAL_TOLERANCE_MS;
}

function isPlausible({ intervalMs, isReliable }: Beat): boolean {
  return isReliable && intervalMs >= SHORTEST_INTERVAL_MS && intervalMs <= LONGEST_INTERVAL_MS;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
