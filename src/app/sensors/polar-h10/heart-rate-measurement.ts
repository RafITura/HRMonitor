/** One notification from the standard Bluetooth Heart Rate Measurement characteristic. */
export interface HeartRateMeasurement {
  readonly beatsPerMinute: number;
  /** `null` when the sensor does not report skin contact. */
  readonly hasSkinContact: boolean | null;
  /** Time between consecutive beats, oldest first. */
  readonly beatIntervalsMs: readonly number[];
}

const FLAG_16_BIT_RATE = 0b0000_0001;
const FLAG_CONTACT_DETECTED = 0b0000_0010;
const FLAG_CONTACT_SUPPORTED = 0b0000_0100;
const FLAG_ENERGY_EXPENDED = 0b0000_1000;
const FLAG_BEAT_INTERVALS = 0b0001_0000;
const INTERVAL_UNITS_PER_SECOND = 1024;

/** Returns `null` when the packet is too short to be valid. */
export function parseHeartRateMeasurement(data: DataView): HeartRateMeasurement | null {
  if (data.byteLength < 2) {
    return null;
  }
  const flags = data.getUint8(0);
  const is16Bit = (flags & FLAG_16_BIT_RATE) !== 0;
  if (is16Bit && data.byteLength < 3) {
    return null;
  }
  const beatsPerMinute = is16Bit ? data.getUint16(1, true) : data.getUint8(1);
  const energyBytes = flags & FLAG_ENERGY_EXPENDED ? 2 : 0;
  const intervalsOffset = (is16Bit ? 3 : 2) + energyBytes;

  return {
    beatsPerMinute,
    hasSkinContact: flags & FLAG_CONTACT_SUPPORTED ? (flags & FLAG_CONTACT_DETECTED) !== 0 : null,
    beatIntervalsMs: flags & FLAG_BEAT_INTERVALS ? readIntervals(data, intervalsOffset) : [],
  };
}

function readIntervals(data: DataView, start: number): number[] {
  const intervals: number[] = [];
  for (let offset = start; offset + 1 < data.byteLength; offset += 2) {
    intervals.push((data.getUint16(offset, true) / INTERVAL_UNITS_PER_SECOND) * 1000);
  }
  return intervals;
}
