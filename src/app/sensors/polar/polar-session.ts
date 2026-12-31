import { Observable, filter, firstValueFrom, fromEvent, map, timeout } from 'rxjs';
import { withTimeout } from '../../shared/async';
import { HeartRateMeasurement, parseHeartRateMeasurement } from './heart-rate-measurement';
import {
  PMD_CONTROL_POINT,
  PMD_DATA,
  PMD_SERVICE,
  PMD_STATUS_ALREADY_IN_STATE,
  PMD_STATUS_SUCCESS,
  PmdResponse,
  PolarStream,
  STREAM_COMMANDS,
  parsePmdResponse,
} from './polar-measurement-data';
import { CommandRefusedError } from './stream-failure';

const CONNECT_TIMEOUT_MS = 20_000;
const GATT_TIMEOUT_MS = 10_000;
/** The first access to protected data may show a pairing prompt that a person has to answer. */
const PAIRING_TIMEOUT_MS = 30_000;

/** One live Bluetooth connection to a Polar sensor. A new session is needed after every drop. */
export class PolarSession {
  private control: BluetoothRemoteGATTCharacteristic | null = null;

  private constructor(private readonly server: BluetoothRemoteGATTServer) {}

  static async open(device: BluetoothDevice): Promise<PolarSession> {
    if (!device.gatt) {
      throw new Error('The chosen device has no GATT server');
    }
    return new PolarSession(await withTimeout(device.gatt.connect(), CONNECT_TIMEOUT_MS));
  }

  get isConnected(): boolean {
    return this.server.connected;
  }

  /** In secure mode the H10 may ask for pairing here, so this allows time to answer. */
  async startHeartRate(): Promise<Observable<HeartRateMeasurement>> {
    const service = await withTimeout(
      this.server.getPrimaryService('heart_rate'),
      PAIRING_TIMEOUT_MS,
    );
    const measurement = await withTimeout(
      service.getCharacteristic('heart_rate_measurement'),
      GATT_TIMEOUT_MS,
    );
    await withTimeout(measurement.startNotifications(), PAIRING_TIMEOUT_MS);
    return packets(measurement, parseHeartRateMeasurement);
  }

  async readBatteryPercent(): Promise<number> {
    const service = await withTimeout(
      this.server.getPrimaryService('battery_service'),
      GATT_TIMEOUT_MS,
    );
    const level = await withTimeout(service.getCharacteristic('battery_level'), GATT_TIMEOUT_MS);
    return (await withTimeout(level.readValue(), GATT_TIMEOUT_MS)).getUint8(0);
  }

  /**
   * Prepares the measurement service and returns its raw packets. Subscribe to them before calling
   * `startStream`.
   */
  async prepareStream(): Promise<Observable<DataView>> {
    const service = await withTimeout(this.server.getPrimaryService(PMD_SERVICE), GATT_TIMEOUT_MS);
    const control = await withTimeout(
      service.getCharacteristic(PMD_CONTROL_POINT),
      GATT_TIMEOUT_MS,
    );
    const data = await withTimeout(service.getCharacteristic(PMD_DATA), GATT_TIMEOUT_MS);
    await withTimeout(control.startNotifications(), PAIRING_TIMEOUT_MS);
    await withTimeout(data.startNotifications(), GATT_TIMEOUT_MS);
    this.control = control;
    return packets(data, (packet) => packet);
  }

  async startStream(stream: PolarStream): Promise<void> {
    const { start, stop } = STREAM_COMMANDS[stream];
    let status = await this.sendCommand(start);
    if (status === PMD_STATUS_ALREADY_IN_STATE) {
      await this.sendCommand(stop);
      status = await this.sendCommand(start);
    }
    if (status !== PMD_STATUS_SUCCESS) {
      throw new CommandRefusedError(`start ${stream}`, status);
    }
  }

  async stopStream(stream: PolarStream): Promise<void> {
    const status = await this.sendCommand(STREAM_COMMANDS[stream].stop);
    if (status !== PMD_STATUS_SUCCESS && status !== PMD_STATUS_ALREADY_IN_STATE) {
      throw new CommandRefusedError(`stop ${stream}`, status);
    }
  }

  close(): void {
    this.server.disconnect();
  }

  private async sendCommand(command: Uint8Array<ArrayBuffer>): Promise<number> {
    const { control } = this;
    if (!control) {
      throw new Error('The measurement service is not prepared');
    }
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
