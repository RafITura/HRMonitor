/**
 * Polar Measurement Data (PMD) protocol, limited to the ECG stream of the H10.
 * Source: "online_measurement.pdf" in https://github.com/polarofficial/polar-ble-sdk
 */
export const PMD_SERVICE = 'fb005c80-02e7-f387-1cad-8acd2d8df0c8';
export const PMD_CONTROL_POINT = 'fb005c81-02e7-f387-1cad-8acd2d8df0c8';
export const PMD_DATA = 'fb005c82-02e7-f387-1cad-8acd2d8df0c8';

export const ECG_SAMPLE_RATE_HZ = 130;

const ECG_MEASUREMENT = 0;
const START_MEASUREMENT = 2;
const STOP_MEASUREMENT = 3;
const SETTING_SAMPLE_RATE = 0;
const SETTING_RESOLUTION = 1;
const ECG_RESOLUTION_BITS = 14;

/** Each setting is encoded as: type, number of values, value as uint16 little endian. */
export const START_ECG_COMMAND = Uint8Array.of(
  START_MEASUREMENT,
  ECG_MEASUREMENT,
  ...[SETTING_SAMPLE_RATE, 1, ECG_SAMPLE_RATE_HZ, 0],
  ...[SETTING_RESOLUTION, 1, ECG_RESOLUTION_BITS, 0],
);
export const STOP_ECG_COMMAND = Uint8Array.of(STOP_MEASUREMENT, ECG_MEASUREMENT);

export const PMD_STATUS_SUCCESS = 0;
export const PMD_STATUS_ALREADY_IN_STATE = 6;

export interface PmdResponse {
  readonly command: number;
  readonly status: number;
}

const RESPONSE_MARKER = 0xf0;
const RESPONSE_MIN_BYTES = 4;

/** Returns `null` for anything that is not a control point response. */
export function parsePmdResponse(data: DataView): PmdResponse | null {
  if (data.byteLength < RESPONSE_MIN_BYTES || data.getUint8(0) !== RESPONSE_MARKER) {
    return null;
  }
  return { command: data.getUint8(1), status: data.getUint8(3) };
}

export interface EcgFrame {
  /** Sensor clock, in milliseconds, at the last sample of the frame. */
  readonly lastSampleTimeMs: number;
  readonly microvolts: readonly number[];
}

const FRAME_HEADER_BYTES = 10;
const FRAME_TYPE_OFFSET = 9;
const ECG_FRAME_TYPE_24_BIT = 0;
const BYTES_PER_SAMPLE = 3;
const NANOSECONDS_PER_MILLISECOND = 1e6;

/** Returns `null` for other measurements, unknown frame types and truncated frames. */
export function parseEcgFrame(data: DataView): EcgFrame | null {
  if (
    data.byteLength < FRAME_HEADER_BYTES + BYTES_PER_SAMPLE ||
    data.getUint8(0) !== ECG_MEASUREMENT ||
    data.getUint8(FRAME_TYPE_OFFSET) !== ECG_FRAME_TYPE_24_BIT
  ) {
    return null;
  }
  const microvolts: number[] = [];
  for (
    let offset = FRAME_HEADER_BYTES;
    offset + BYTES_PER_SAMPLE <= data.byteLength;
    offset += BYTES_PER_SAMPLE
  ) {
    microvolts.push(data.getUint16(offset, true) | (data.getInt8(offset + 2) << 16));
  }
  return {
    lastSampleTimeMs: Number(data.getBigUint64(1, true)) / NANOSECONDS_PER_MILLISECOND,
    microvolts,
  };
}
