import { dataView } from '../../testing/fake-polar-sensor';
import {
  STREAM_COMMANDS,
  isReliable,
  parseEcgFrame,
  parsePmdResponse,
  parsePulseIntervals,
} from './polar-measurement-data';

const TIMESTAMP_1000_MS = [0x00, 0xca, 0x9a, 0x3b, 0, 0, 0, 0];

describe('Polar measurement data', () => {
  it('asks for ECG at 130 Hz and 14 bits', () => {
    expect([...STREAM_COMMANDS.ecg.start]).toEqual([2, 0, 0, 1, 130, 0, 1, 1, 14, 0]);
  });

  it('asks for PPI without settings', () => {
    expect([...STREAM_COMMANDS.ppi.start]).toEqual([2, 3]);
    expect([...STREAM_COMMANDS.ppi.stop]).toEqual([3, 3]);
  });

  it('reads pulse intervals as the Polar SDK does', () => {
    // The same bytes as in PpiDataTest.kt of the Polar BLE SDK.
    const content = [0x80, 0x80, 0x80, 0x80, 0x80, 0xff, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
    expect(parsePulseIntervals(dataView([3, ...Array<number>(9).fill(0), ...content]))).toEqual([
      { intervalMs: 32_896, errorEstimateMs: 32_896, hasMovement: true },
      { intervalMs: 1, errorEstimateMs: 1, hasMovement: false },
    ]);
  });

  it('rejects damaged and foreign pulse interval frames', () => {
    const header = [3, ...Array<number>(9).fill(0)];
    expect(parsePulseIntervals(dataView(header))).toBeNull();
    expect(parsePulseIntervals(dataView([...header, 72, 0x20, 0x03]))).toBeNull();
    expect(parsePulseIntervals(dataView([0, ...header.slice(1), 1, 1, 1, 1, 1, 1]))).toBeNull();
  });

  it('trusts only intervals without movement', () => {
    const interval = { intervalMs: 800, errorEstimateMs: 10, hasMovement: false };
    expect(isReliable(interval)).toBe(true);
    expect(isReliable({ ...interval, hasMovement: true })).toBe(false);
    expect(isReliable({ ...interval, intervalMs: 0 })).toBe(false);
  });

  it('reads signed 24-bit samples and the timestamp', () => {
    const frame = dataView([0, ...TIMESTAMP_1000_MS, 0, 0xe8, 0x03, 0x00, 0xff, 0xff, 0xff]);
    expect(parseEcgFrame(frame)).toEqual({ lastSampleTimeMs: 1000, microvolts: [1000, -1] });
  });

  it('rejects other measurements, unknown frame types and frames without samples', () => {
    expect(parseEcgFrame(dataView([2, ...TIMESTAMP_1000_MS, 0, 1, 0, 0]))).toBeNull();
    expect(parseEcgFrame(dataView([0, ...TIMESTAMP_1000_MS, 1, 1, 0, 0]))).toBeNull();
    expect(parseEcgFrame(dataView([0, ...TIMESTAMP_1000_MS, 0]))).toBeNull();
  });

  it('reads control point responses', () => {
    expect(parsePmdResponse(dataView([0xf0, 2, 0, 6, 0]))).toEqual({ command: 2, status: 6 });
    expect(parsePmdResponse(dataView([0x0f, 2, 0, 0]))).toBeNull();
  });
});
