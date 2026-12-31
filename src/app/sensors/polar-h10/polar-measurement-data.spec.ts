import { dataView } from '../../testing/fake-h10';
import { START_ECG_COMMAND, parseEcgFrame, parsePmdResponse } from './polar-measurement-data';

const TIMESTAMP_1000_MS = [0x00, 0xca, 0x9a, 0x3b, 0, 0, 0, 0];

describe('Polar measurement data', () => {
  it('asks for ECG at 130 Hz and 14 bits', () => {
    expect([...START_ECG_COMMAND]).toEqual([2, 0, 0, 1, 130, 0, 1, 1, 14, 0]);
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
