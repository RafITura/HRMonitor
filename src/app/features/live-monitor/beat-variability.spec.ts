import { measureVariability } from './beat-variability';
import { Beat } from './live-signal-store';

const MINUTE_MS = 60_000;

/** Beats that follow each other without gaps. */
function beatsFrom(intervalsMs: readonly number[], startMs = 0): Beat[] {
  let receivedAtMs = startMs;
  return intervalsMs.map((intervalMs) => {
    receivedAtMs += intervalMs;
    return { receivedAtMs, intervalMs, isReliable: true };
  });
}

const steady = (count: number, intervalMs: number): number[] =>
  Array<number>(count).fill(intervalMs);
const alternating = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => (index % 2 === 0 ? 780 : 820));

function measure(beats: readonly Beat[]): ReturnType<typeof measureVariability> {
  return measureVariability(beats, beats.at(-1)?.receivedAtMs ?? 0, MINUTE_MS);
}

describe('measureVariability', () => {
  it('is zero for a perfectly even rhythm', () => {
    expect(measure(beatsFrom(steady(40, 800)))).toEqual({ rmssdMs: 0, sdnnMs: 0 });
  });

  it('calculates RMSSD and SDNN', () => {
    const result = measure(beatsFrom(alternating(40)));
    expect(result?.rmssdMs).toBeCloseTo(40);
    expect(result?.sdnnMs).toBeCloseTo(Math.sqrt((40 * 20 ** 2) / 39));
  });

  it('waits for enough beats', () => {
    expect(measure([])).toBeNull();
    expect(measure(beatsFrom(steady(30, 800)))).toBeNull();
    expect(measure(beatsFrom(steady(31, 800)))).not.toBeNull();
  });

  it('ignores beats older than the measured period', () => {
    const old = beatsFrom(steady(40, 1_200));
    const recent = beatsFrom(steady(40, 800), 200_000);
    expect(measure([...old, ...recent])).toEqual({ rmssdMs: 0, sdnnMs: 0 });
  });

  it('does not compare beats across a gap in the data', () => {
    const before = beatsFrom(steady(20, 700));
    const after = beatsFrom(steady(20, 900), 24_000);
    const result = measure([...before, ...after]);
    expect(result?.rmssdMs).toBe(0);
    expect(result?.sdnnMs).toBeGreaterThan(90);
  });

  it('accepts beats that arrive a little late', () => {
    const beats = beatsFrom(steady(40, 800)).map((beat, index) => ({
      ...beat,
      receivedAtMs: beat.receivedAtMs + (index % 3) * 400,
    }));
    expect(measure(beats)?.rmssdMs).toBe(0);
  });

  it('leaves out intervals that a heart is unlikely to produce', () => {
    const beats = beatsFrom([...steady(20, 800), 2_400, 200, ...steady(20, 800)]);
    expect(measure(beats)).toEqual({ rmssdMs: 0, sdnnMs: 0 });
  });

  it('leaves out unreliable beats and does not compare across them', () => {
    const beats = beatsFrom([...steady(20, 800), 1_200, ...steady(20, 900)]).map((beat) => ({
      ...beat,
      isReliable: beat.intervalMs !== 1_200,
    }));
    expect(measure(beats)?.rmssdMs).toBe(0);
  });

  it('keeps early and late beats that are plausible', () => {
    const beats = beatsFrom([...steady(20, 800), 500, 1_100, ...steady(20, 800)]);
    expect(measure(beats)?.rmssdMs).toBeGreaterThan(100);
  });
});
