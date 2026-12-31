/**
 * Polar Measurement Data (PMD) protocol, limited to ECG (H10) and pulse-to-pulse intervals, PPI
 * (Verity Sense).
 * Source: "online_measurement.pdf" in https://github.com/polarofficial/polar-ble-sdk
 */
export const PMD_SERVICE = 'fb005c80-02e7-f387-1cad-8acd2d8df0c8';
export const PMD_CONTROL_POINT = 'fb005c81-02e7-f387-1cad-8acd2d8df0c8';
export const PMD_DATA = 'fb005c82-02e7-f387-1cad-8acd2d8df0c8';

export const ECG_SAMPLE_RATE_HZ = 130;

export type PolarStream = 'ecg' | 'ppi';

const ECG_MEASUREMENT = 0;
const PPI_MEASUREMENT = 3;
const START_MEASUREMENT = 2;
const STOP_MEASUREMENT = 3;
const SETTING_SAMPLE_RATE = 0;
const SETTING_RESOLUTION = 1;
const ECG_RESOLUTION_BITS = 14;

/** Each setting is encoded as: type, number of values, value as uint16 little endian. */
const START_ECG_COMMAND = Uint8Array.of(
  START_MEASUREMENT,
  ECG_MEASUREMENT,
  ...[SETTING_SAMPLE_RATE, 1, ECG_SAMPLE_RATE_HZ, 0],
  ...[SETTING_RESOLUTION, 1, ECG_RESOLUTION_BITS, 0],
);
const STOP_ECG_COMMAND = Uint8Array.of(STOP_MEASUREMENT, ECG_MEASUREMENT);

export interface StreamCommands {
  readonly start: Uint8Array<ArrayBuffer>;
  readonly stop: Uint8Array<ArrayBuffer>;
}

export const STREAM_COMMANDS: Readonly<Record<PolarStream, StreamCommands>> = {
  ecg: { start: START_ECG_COMMAND, stop: STOP_ECG_COMMAND },
  // PPI has no settings to choose.
  ppi: {
    start: Uint8Array.of(START_MEASUREMENT, PPI_MEASUREMENT),
    stop: Uint8Array.of(STOP_MEASUREMENT, PPI_MEASUREMENT),
  },
};

export const PMD_STATUS_SUCCESS = 0;
export const PMD_STATUS_INVALID_MEASUREMENT = 2;
export const PMD_STATUS_NOT_SUPPORTED = 3;
export const PMD_STATUS_ALREADY_IN_STATE = 6;
export const PMD_STATUS_INVALID_STATE = 12;
export const PMD_STATUS_IN_CHARGER = 13;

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

/** One time between two pulse waves, measured optically. */
export interface PulseInterval {
  readonly intervalMs: number;
  readonly errorEstimateMs: number;
  /** The sensor detected movement, which makes the interval unusable. */
  readonly hasMovement: boolean;
}

const RAW_PPI_FRAME_TYPE = 0;
const BYTES_PER_PULSE_INTERVAL = 6;
const FLAG_MOVEMENT = 0b0000_0001;

/**
 * Oldest first. Returns `null` for other measurements, unknown frame types and damaged frames.
 * Each entry is: heart rate, interval and error estimate as uint16 little endian, flags.
 */
export function parsePulseIntervals(data: DataView): readonly PulseInterval[] | null {
  const contentBytes = data.byteLength - FRAME_HEADER_BYTES;
  if (
    contentBytes <= 0 ||
    contentBytes % BYTES_PER_PULSE_INTERVAL !== 0 ||
    data.getUint8(0) !== PPI_MEASUREMENT ||
    data.getUint8(FRAME_TYPE_OFFSET) !== RAW_PPI_FRAME_TYPE
  ) {
    return null;
  }
  return Array.from({ length: contentBytes / BYTES_PER_PULSE_INTERVAL }, (_, index) => {
    const offset = FRAME_HEADER_BYTES + index * BYTES_PER_PULSE_INTERVAL;
    return {
      intervalMs: data.getUint16(offset + 1, true),
      errorEstimateMs: data.getUint16(offset + 3, true),
      hasMovement: (data.getUint8(offset + 5) & FLAG_MOVEMENT) !== 0,
    };
  });
}

/** The sensor also sends entries without a usable interval. They still take part in timing. */
export function isReliable({ intervalMs, hasMovement }: PulseInterval): boolean {
  return intervalMs > 0 && !hasMovement;
}
