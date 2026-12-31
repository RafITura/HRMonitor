import { EcgTimeline } from './ecg-timeline';

const SAMPLES = 13; // 100 ms at 130 Hz
const frame = (lastSampleTimeMs: number, value = 0) => ({
  lastSampleTimeMs,
  microvolts: Array.from({ length: SAMPLES }, () => value),
});

describe('EcgTimeline', () => {
  it('spaces samples evenly across consecutive frames', () => {
    const timeline = new EcgTimeline();
    timeline.append(frame(1_000), 0);
    timeline.append(frame(1_100), 100);
    const times = timeline.windowAt(5_000, 10_000).samples.map((sample) => sample.timeMs);
    const steps = times.slice(1).map((time, index) => time - times[index]);
    expect(times).toHaveLength(2 * SAMPLES);
    steps.forEach((step) => expect(step).toBeCloseTo(1000 / 130, 3));
  });

  it('leaves a gap where frames were lost', () => {
    const timeline = new EcgTimeline();
    timeline.append(frame(1_000), 0);
    timeline.append(frame(1_500), 500);
    const times = timeline.windowAt(5_000, 10_000).samples.map((sample) => sample.timeMs);
    expect(times[SAMPLES] - times[SAMPLES - 1]).toBeGreaterThan(400);
  });

  it('starts over when the sensor clock goes back', () => {
    const timeline = new EcgTimeline();
    timeline.append(frame(9_000, 1), 0);
    timeline.append(frame(1_000, 2), 100);
    const values = timeline.windowAt(5_000, 10_000).samples.map((sample) => sample.microvolts);
    expect(new Set(values)).toEqual(new Set([2]));
  });

  it('is empty after clearing', () => {
    const timeline = new EcgTimeline();
    timeline.append(frame(1_000), 0);
    timeline.clear();
    expect(timeline.windowAt(5_000, 10_000).samples).toEqual([]);
  });
});
