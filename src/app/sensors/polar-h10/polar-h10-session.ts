import { Observable, filter, firstValueFrom, fromEvent, map, timeout } from 'rxjs';
import { withTimeout } from '../../shared/async';
import { HeartRateMeasurement, parseHeartRateMeasurement } from './heart-rate-measurement';
import {
  EcgFrame,
  PMD_CONTROL_POINT,
  PMD_DATA,
  PMD_SERVICE,
  PMD_STATUS_ALREADY_IN_STATE,
  PMD_STATUS_SUCCESS,
  PmdResponse,
  START_ECG_COMMAND,
  STOP_ECG_COMMAND,
  parseEcgFrame,
  parsePmdResponse,
} from './polar-measurement-data';

const CONNECT_TIMEOUT_MS = 20_000;
const GATT_TIMEOUT_MS = 10_000;
/** The first access to the ECG service may show a pairing prompt that a person has to answer. */
const PAIRING_TIMEOUT_MS = 30_000;

interface EcgCharacteristics {
  readonly control: BluetoothRemoteGATTCharacteristic;
  readonly data: BluetoothRemoteGATTCharacteristic;
}

/** One live Bluetooth connection to a Polar H10. A new session is needed after every drop. */
export class PolarH10Session {
  readonly heartRate$: Observable<HeartRateMeasurement>;
  private ecg: EcgCharacteristics | null = null;

  private constructor(
    private readonly server: BluetoothRemoteGATTServer,
    private readonly heartRate: BluetoothRemoteGATTCharacteristic,
  ) {
    this.heartRate$ = packets(heartRate, parseHeartRateMeasurement);
  }

  static async open(device: BluetoothDevice): Promise<PolarH10Session> {
    if (!device.gatt) {
      throw new Error('The chosen device has no GATT server');
    }
    const server = await withTimeout(device.gatt.connect(), CONNECT_TIMEOUT_MS);
    const service = await withTimeout(server.getPrimaryService('heart_rate'), GATT_TIMEOUT_MS);
    const characteristic = await withTimeout(
      service.getCharacteristic('heart_rate_measurement'),
      GATT_TIMEOUT_MS,
    );
    return new PolarH10Session(server, characteristic);
  }

  get isConnected(): boolean {
    return this.server.connected;
  }

  async startHeartRate(): Promise<void> {
    await withTimeout(this.heartRate.startNotifications(), GATT_TIMEOUT_MS);
  }

  async readBatteryPercent(): Promise<number> {
    const service = await withTimeout(
      this.server.getPrimaryService('battery_service'),
      GATT_TIMEOUT_MS,
    );
    const level = await withTimeout(service.getCharacteristic('battery_level'), GATT_TIMEOUT_MS);
    return (await withTimeout(level.readValue(), GATT_TIMEOUT_MS)).getUint8(0);
  }

  /** Prepares the ECG service. Subscribe to the result before calling `startEcg`. */
  async prepareEcg(): Promise<Observable<EcgFrame>> {
    const service = await withTimeout(this.server.getPrimaryService(PMD_SERVICE), GATT_TIMEOUT_MS);
    const control = await withTimeout(
      service.getCharacteristic(PMD_CONTROL_POINT),
      GATT_TIMEOUT_MS,
    );
    const data = await withTimeout(service.getCharacteristic(PMD_DATA), GATT_TIMEOUT_MS);
    await withTimeout(control.startNotifications(), PAIRING_TIMEOUT_MS);
    await withTimeout(data.startNotifications(), GATT_TIMEOUT_MS);
    this.ecg = { control, data };
    return packets(data, parseEcgFrame);
  }

  async startEcg(): Promise<void> {
    let status = await this.sendEcgCommand(START_ECG_COMMAND);
    if (status === PMD_STATUS_ALREADY_IN_STATE) {
      await this.sendEcgCommand(STOP_ECG_COMMAND);
      status = await this.sendEcgCommand(START_ECG_COMMAND);
    }
    if (status !== PMD_STATUS_SUCCESS) {
      throw new Error(`H10 refused to start ECG (status ${status})`);
    }
  }

  async stopEcg(): Promise<void> {
    const status = await this.sendEcgCommand(STOP_ECG_COMMAND);
    if (status !== PMD_STATUS_SUCCESS && status !== PMD_STATUS_ALREADY_IN_STATE) {
      throw new Error(`H10 refused to stop ECG (status ${status})`);
    }
  }

  close(): void {
    this.server.disconnect();
  }

  private async sendEcgCommand(command: Uint8Array<ArrayBuffer>): Promise<number> {
    if (!this.ecg) {
      throw new Error('ECG is not prepared');
    }
    const { control } = this.ecg;
    const response = firstValueFrom(
      packets<PmdResponse>(control, parsePmdResponse).pipe(
        filter((candidate) => candidate.command === command[0]),
        timeout(GATT_TIMEOUT_MS),
      ),
    );
    const [{ status }] = await Promise.all([
      response,
      withTimeout(control.writeValueWithResponse(command), GATT_TIMEOUT_MS),
    ]);
    return status;
  }
}

/** Streams the notifications that `parse` recognises and skips the rest. */
function packets<T>(
  characteristic: BluetoothRemoteGATTCharacteristic,
  parse: (data: DataView) => T | null,
): Observable<T> {
  return fromEvent(characteristic, 'characteristicvaluechanged').pipe(
    map(() => (characteristic.value ? parse(characteristic.value) : null)),
    filter((packet): packet is NonNullable<typeof packet> => packet !== null),
  );
}
