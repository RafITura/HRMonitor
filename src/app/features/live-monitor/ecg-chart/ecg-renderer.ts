import { EcgWindow } from '../ecg-timeline';

export interface EcgChartColors {
  readonly minorGrid: string;
  readonly majorGrid: string;
  readonly trace: string;
}

export interface ChartSize {
  readonly width: number;
  readonly height: number;
}

/** The part of the voltage axis that is visible, in microvolts. */
export interface VoltageRange {
  readonly center: number;
  readonly span: number;
}

export const INITIAL_VOLTAGE_RANGE: VoltageRange = { center: 0, span: 2_000 };

const MIN_SPAN_MICROVOLTS = 1_000;
const HEADROOM = 1.25;
const RANGE_SMOOTHING = 0.08;
const MINOR_GRID_MS = 200;
const MINOR_GRIDS_PER_MAJOR = 5;
const VOLTAGE_GRID_MICROVOLTS = 500;
/** A longer pause between samples is lost data, and is drawn as a gap. */
const MAX_JOINED_PAUSE_MS = 40;
const TRACE_WIDTH = 1.8;

/** Moves the range gradually towards what fits the samples, so the trace does not jump. */
export function followVoltage(range: VoltageRange, { samples }: EcgWindow): VoltageRange {
  if (samples.length === 0) {
    return range;
  }
  const values = samples.map((sample) => sample.microvolts);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const targetSpan = Math.max(MIN_SPAN_MICROVOLTS, (high - low) * HEADROOM);
  return {
    center: range.center + ((low + high) / 2 - range.center) * RANGE_SMOOTHING,
    span: range.span + (targetSpan - range.span) * RANGE_SMOOTHING,
  };
}

export function drawEcg(
  context: CanvasRenderingContext2D,
  size: ChartSize,
  ecg: EcgWindow,
  range: VoltageRange,
  colors: EcgChartColors,
): void {
  const toY = (microvolts: number): number =>
    size.height / 2 - ((microvolts - range.center) / range.span) * size.height;
  context.clearRect(0, 0, size.width, size.height);
  drawGrid(context, size, ecg.durationMs, range, toY, colors);
  drawTrace(context, size, ecg, toY, colors.trace);
}

function drawGrid(
  context: CanvasRenderingContext2D,
  { width, height }: ChartSize,
  durationMs: number,
  { center, span }: VoltageRange,
  toY: (microvolts: number) => number,
  colors: EcgChartColors,
): void {
  const columns = durationMs / MINOR_GRID_MS;
  for (let column = 0; column <= columns; column++) {
    const x = (column / columns) * width;
    const isMajor = column % MINOR_GRIDS_PER_MAJOR === 0;
    drawLine(context, [x, 0], [x, height], isMajor ? colors.majorGrid : colors.minorGrid);
  }
  const lowest = Math.ceil((center - span / 2) / VOLTAGE_GRID_MICROVOLTS) * VOLTAGE_GRID_MICROVOLTS;
  for (let level = lowest; level < center + span / 2; level += VOLTAGE_GRID_MICROVOLTS) {
    drawLine(context, [0, toY(level)], [width, toY(level)], colors.minorGrid);
  }
}

function drawLine(
  context: CanvasRenderingContext2D,
  from: readonly [number, number],
  to: readonly [number, number],
  color: string,
): void {
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(...from);
  context.lineTo(...to);
  context.stroke();
}

function drawTrace(
  context: CanvasRenderingContext2D,
  { width }: ChartSize,
  { samples, startMs, durationMs }: EcgWindow,
  toY: (microvolts: number) => number,
  color: string,
): void {
  context.strokeStyle = color;
  context.lineWidth = TRACE_WIDTH;
  context.lineJoin = 'round';
  context.beginPath();
  let previousMs = Number.NEGATIVE_INFINITY;
  for (const { timeMs, microvolts } of samples) {
    const x = ((timeMs - startMs) / durationMs) * width;
    if (timeMs - previousMs > MAX_JOINED_PAUSE_MS) {
      context.moveTo(x, toY(microvolts));
    } else {
      context.lineTo(x, toY(microvolts));
    }
    previousMs = timeMs;
  }
  context.stroke();
}
