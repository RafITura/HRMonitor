/** In-memory stand-in for the Web Bluetooth objects of a Polar sensor. */
class FakeCharacteristic extends EventTarget {
  value?: DataView;
  readonly startNotifications = vi.fn(async () => this);

  constructor(private readonly onWrite: (command: number[]) => void = () => undefined) {
    super();
  }

  async readValue(): Promise<DataView> {
    if (!this.value) {
      throw new Error('No value');
    }
    return this.value;
  }

  async writeValueWithResponse(command: Uint8Array): Promise<void> {
    this.onWrite([...command]);
  }

  notify(bytes: readonly number[]): void {
    this.value = dataView(bytes);
    this.dispatchEvent(new Event('characteristicvaluechanged'));
  }
}

export class FakePolarSensor extends EventTarget {
  readonly heartRate = new FakeCharacteristic();
  readonly battery = new FakeCharacteristic();
  readonly streamData = new FakeCharacteristic();
  readonly streamControl = new FakeCharacteristic((command) => this.answer(command));
  readonly commands: number[] = [];
  /** Status codes for the next stream commands. Success when empty; `null` means no answer. */
  readonly nextStatuses: (number | null)[] = [];
  failingConnects = 0;
  /** Behaves like an unpaired H10 in secure mode: accepts the ECG command, then disconnects. */
  hangsUpOnStart = false;
  connectCount = 0;

  readonly gatt = {
    connected: false,
    connect: async () => {
      this.connectCount++;
      if (this.failingConnects > 0) {
        this.failingConnects--;
        throw new Error('Out of range');
      }
      this.gatt.connected = true;
      return this.gatt;
    },
    disconnect: () => {
      if (this.gatt.connected) {
        this.gatt.connected = false;
        this.dispatchEvent(new Event('gattserverdisconnected'));
      }
    },
    getPrimaryService: async () => ({
      getCharacteristic: async (name: string) => this.characteristic(name),
    }),
  };

  constructor(public name = 'Polar H10 12345678') {
    super();
    this.battery.value = dataView([87]);
  }

  asBluetooth(): Bluetooth {
    return { requestDevice: async () => this } as unknown as Bluetooth;
  }

  private answer(command: number[]): void {
    this.commands.push(command[0]);
    const status = this.nextStatuses.length > 0 ? this.nextStatuses.shift() : 0;
    if (status !== null && status !== undefined) {
      queueMicrotask(() => this.streamControl.notify([0xf0, command[0], command[1], status, 0]));
      if (this.hangsUpOnStart) {
        setTimeout(() => this.gatt.disconnect(), 5);
      }
    }
  }

  private characteristic(name: string): FakeCharacteristic {
    switch (name) {
      case 'heart_rate_measurement':
        return this.heartRate;
      case 'battery_level':
        return this.battery;
      case 'fb005c81-02e7-f387-1cad-8acd2d8df0c8':
        return this.streamControl;
      case 'fb005c82-02e7-f387-1cad-8acd2d8df0c8':
        return this.streamData;
      default:
        throw new Error(`Unknown characteristic ${name}`);
    }
  }
}

export function dataView(bytes: readonly number[]): DataView {
  return new DataView(Uint8Array.from(bytes).buffer);
}
