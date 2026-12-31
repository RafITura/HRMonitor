import { PolarStream } from './polar-measurement-data';

export type PolarModelId = 'h10' | 'verity-sense';

/** What the app needs to know about each supported sensor. */
export interface PolarModel {
  readonly id: PolarModelId;
  readonly name: string;
  readonly bluetoothNamePrefixes: readonly string[];
  /** The measurement that is started in addition to heart rate. */
  readonly stream: PolarStream;
  /** A longer silence means that the heart rate signal is lost. */
  readonly longestHeartRateGapMs: number;
  /**
   * After this many short connections in a row the sensor is taken to refuse the stream, and only
   * heart rate is used. An unpaired H10 in secure mode always hangs up after the ECG command. The
   * Verity Sense gets more chances, because its first data takes long and a drop may be accidental.
   */
  readonly shortLinksBeforeFallback: number;
  /**
   * Polar says that the skin contact flag of the Verity Sense cannot be trusted. Its beat
   * intervals come from the PPI stream, so any in the heart rate packets are left out.
   */
  readonly heartRateIsRateOnly: boolean;
}

const H10: PolarModel = {
  id: 'h10',
  name: 'Polar H10',
  bluetoothNamePrefixes: ['Polar H10'],
  stream: 'ecg',
  longestHeartRateGapMs: 4_000,
  shortLinksBeforeFallback: 1,
  heartRateIsRateOnly: false,
};

const VERITY_SENSE: PolarModel = {
  id: 'verity-sense',
  name: 'Polar Verity Sense',
  bluetoothNamePrefixes: ['Polar Sense', 'Polar Verity Sense'],
  stream: 'ppi',
  // While PPI is on, heart rate is updated only every 5 seconds.
  longestHeartRateGapMs: 11_000,
  shortLinksBeforeFallback: 2,
  heartRateIsRateOnly: true,
};

export const POLAR_MODELS: readonly PolarModel[] = [H10, VERITY_SENSE];

/** The device picker only offers supported models, so the name always matches one of them. */
export function polarModelOf(device: Pick<BluetoothDevice, 'name'>): PolarModel {
  const model = POLAR_MODELS.find(({ bluetoothNamePrefixes }) =>
    bluetoothNamePrefixes.some((prefix) => device.name?.startsWith(prefix)),
  );
  if (!model) {
    throw new Error('The chosen device is not a supported Polar sensor');
  }
  return model;
}

export function polarModelName(id: PolarModelId): string {
  return POLAR_MODELS.find((model) => model.id === id)?.name ?? id;
}
