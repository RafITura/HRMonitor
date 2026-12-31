import { Beat } from '../live-signal-store';

export interface BeatPoint {
  readonly id: number;
  readonly xPercent: number;
  readonly yPercent: number;
}

export interface GridLine {
  readonly intervalMs: number;
  readonly yPercent: number;
}

export interface BeatIntervalPlot {
  readonly points: readonly BeatPoint[];
  readonly gridLines: readonly GridLine[];
}

const DEFAULT_LOW_MS = 500;
const DEFAULT_HIGH_MS = 1_100;
const MARGIN_MS = 50;
const FINE_GRID_MS = 200;
const COARSE_GRID_MS = 500;
const COARSE_GRID_FROM_MS = 1_500;

/** Lays out beats on a chart whose right edge is `nowMs`. */
export function plotBeatIntervals(
  beats: readonly Beat[],
  nowMs: number,
  durationMs: number,
): BeatIntervalPlot {
  // A beat may be newer than the last clock tick, so it is pinned to the right edge.
  const visible = beats.filter((beat) => beat.isReliable && beat.receivedAtMs > nowMs - durationMs);
  const intervals = visible.map((beat) => beat.intervalMs);
  const low = Math.min(DEFAULT_LOW_MS, ...intervals) - MARGIN_MS;
  const high = Math.max(DEFAULT_HIGH_MS, ...intervals) + MARGIN_MS;
  const toY = (intervalMs: number): number => 100 - ((intervalMs - low) / (high - low)) * 100;

  return {
    points: visible.map((beat) => ({
      id: beat.receivedAtMs,
      xPercent: Math.min(100, 100 - ((nowMs - beat.receivedAtMs) / durationMs) * 100),
      yPercent: toY(beat.intervalMs),
    })),
    gridLines: gridLevels(low, high).map((intervalMs) => ({
      intervalMs,
      yPercent: toY(intervalMs),
    })),
  };
}

function gridLevels(low: number, high: number): number[] {
  const step = high - low > COARSE_GRID_FROM_MS ? COARSE_GRID_MS : FINE_GRID_MS;
  const first = Math.ceil(low / step) * step;
  const count = Math.ceil((high - first) / step);
  return Array.from({ length: count }, (_, index) => first + index * step);
}
