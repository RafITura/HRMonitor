import { plotBeatIntervals } from './beat-interval-scale';

describe('plotBeatIntervals', () => {
  it('puts the newest beat at the right edge and drops old ones', () => {
    const beats = [
      { receivedAtMs: 1_000, intervalMs: 800 },
      { receivedAtMs: 70_000, intervalMs: 800 },
      { receivedAtMs: 100_200, intervalMs: 800 },
    ];
    const { points } = plotBeatIntervals(beats, 100_000, 60_000);
    expect(points.map((point) => point.xPercent)).toEqual([50, 100]);
  });

  it('widens the scale so that extreme beats stay visible', () => {
    const beats = [300, 2_400].map((intervalMs, index) => ({ receivedAtMs: index, intervalMs }));
    const { points, gridLines } = plotBeatIntervals(beats, 1, 60_000);
    [...points, ...gridLines].forEach(({ yPercent }) => {
      expect(yPercent).toBeGreaterThanOrEqual(0);
      expect(yPercent).toBeLessThanOrEqual(100);
    });
  });
});
