import { dataView } from '../../testing/fake-polar-sensor';
import { parseHeartRateMeasurement } from './heart-rate-measurement';

describe('parseHeartRateMeasurement', () => {
  it('reads an 8-bit heart rate above 127', () => {
    expect(parseHeartRateMeasurement(dataView([0x00, 190]))).toEqual({
      beatsPerMinute: 190,
      hasSkinContact: null,
      beatIntervalsMs: [],
    });
  });

  it('reads a 16-bit heart rate', () => {
    expect(parseHeartRateMeasurement(dataView([0x01, 0x2c, 0x01]))?.beatsPerMinute).toBe(300);
  });

  it('converts beat intervals from 1/1024 s to milliseconds', () => {
    const result = parseHeartRateMeasurement(dataView([0x10, 60, 0x00, 0x04, 0x00, 0x02]));
    expect(result?.beatIntervalsMs).toEqual([1000, 500]);
  });

  it('skips the energy field before the intervals', () => {
    const result = parseHeartRateMeasurement(dataView([0x18, 60, 0xff, 0xff, 0x00, 0x04]));
    expect(result?.beatIntervalsMs).toEqual([1000]);
  });

  it('reports skin contact only when the sensor supports it', () => {
    expect(parseHeartRateMeasurement(dataView([0x04, 60]))?.hasSkinContact).toBe(false);
    expect(parseHeartRateMeasurement(dataView([0x06, 60]))?.hasSkinContact).toBe(true);
  });

  it('rejects truncated packets', () => {
    expect(parseHeartRateMeasurement(dataView([0x00]))).toBeNull();
    expect(parseHeartRateMeasurement(dataView([0x01, 60]))).toBeNull();
  });
});
