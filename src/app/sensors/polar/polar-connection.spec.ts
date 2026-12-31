import { TestBed } from '@angular/core/testing';
import { WEB_BLUETOOTH } from '../../shared/browser-tokens';
import { FakePolarSensor } from '../../testing/fake-polar-sensor';
import { HeartRateMeasurement } from './heart-rate-measurement';
import { PolarConnection } from './polar-connection';

const START = 2;
const STOP = 3;
/** One zero sample at sensor time zero. */
const ECG_FRAME = Array<number>(13).fill(0);

function setUp(bluetooth: Bluetooth | undefined): PolarConnection {
  TestBed.configureTestingModule({
    providers: [{ provide: WEB_BLUETOOTH, useValue: bluetooth }],
  });
  return TestBed.inject(PolarConnection);
}

describe('PolarConnection', () => {
  let sensor: FakePolarSensor;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    sensor = new FakePolarSensor();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function connect(connection: PolarConnection): Promise<void> {
    void connection.connect();
    await vi.advanceTimersByTimeAsync(10);
  }

  it('streams heart rate, ECG and battery after connecting', async () => {
    const connection = setUp(sensor.asBluetooth());
    const readings: HeartRateMeasurement[] = [];
    connection.heartRate$.subscribe((reading) => readings.push(reading));

    await connect(connection);
    sensor.heartRate.notify([0x00, 72]);

    expect(connection.phase()).toBe('connected');
    expect(connection.streamStatus()).toBe('streaming');
    expect(connection.batteryPercent()).toBe(87);
    expect(readings.map((reading) => reading.beatsPerMinute)).toEqual([72]);
  });

  it('restarts ECG that was left running', async () => {
    sensor.nextStatuses.push(6);
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    expect(sensor.commands).toEqual([START, STOP, START]);
    expect(connection.streamStatus()).toBe('streaming');
  });

  it('keeps heart rate when ECG is refused', async () => {
    sensor.nextStatuses.push(1);
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    expect(connection.phase()).toBe('connected');
    expect(connection.streamStatus()).toBe('unavailable');
  });

  it('reconnects after a drop, and retries while the sensor is out of range', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    await vi.advanceTimersByTimeAsync(11_000);

    sensor.failingConnects = 1;
    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(10);
    expect(connection.phase()).toBe('reconnecting');
    expect(connection.streamStatus()).toBe('off');

    await vi.advanceTimersByTimeAsync(4_000);
    expect(connection.phase()).toBe('connected');
    expect(sensor.connectCount).toBe(3);
  });

  it('falls back to heart rate when the sensor hangs up on the ECG request', async () => {
    const connection = setUp(sensor.asBluetooth());
    sensor.hangsUpOnStart = true;
    await connect(connection);
    expect(connection.phase()).toBe('reconnecting');
    expect(connection.problem()).toBe('pairing-needed');

    await vi.advanceTimersByTimeAsync(5_100);
    expect(connection.phase()).toBe('connected');
    expect(connection.streamStatus()).toBe('unavailable');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sensor.connectCount).toBe(2);

    await connection.stop();
    expect(connection.problem()).toBeNull();
  });

  it('tries ECG again after a stop and a new connection', async () => {
    const connection = setUp(sensor.asBluetooth());
    sensor.hangsUpOnStart = true;
    await connect(connection);
    await connection.stop();
    sensor.hangsUpOnStart = false;
    await connect(connection);
    expect(connection.streamStatus()).toBe('streaming');
    expect(connection.problem()).toBeNull();
  });

  it('keeps ECG after a drop that follows a stable connection', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    await vi.advanceTimersByTimeAsync(11_000);
    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(1_500);
    expect(connection.streamStatus()).toBe('streaming');
    expect(connection.problem()).toBeNull();
  });

  it('keeps ECG after an early drop when ECG data had already arrived', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    sensor.streamData.notify(ECG_FRAME);
    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(10);
    expect(connection.phase()).toBe('reconnecting');
    expect(connection.problem()).toBeNull();

    await vi.advanceTimersByTimeAsync(1_500);
    expect(connection.streamStatus()).toBe('streaming');
  });

  it('keeps ECG when a reconnect drops before new ECG data arrives', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    sensor.streamData.notify(ECG_FRAME);
    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(1_100);
    expect(connection.phase()).toBe('connected');

    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(2_500);
    expect(connection.streamStatus()).toBe('streaming');
    expect(connection.problem()).toBeNull();
  });

  it('warns that ECG may be running when stopped after an early drop', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    sensor.streamData.notify(ECG_FRAME);
    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(10);
    await connection.stop();
    expect(connection.problem()).toBe('stream-may-be-running');
  });

  it('does not duplicate readings after a reconnect', async () => {
    const connection = setUp(sensor.asBluetooth());
    let count = 0;
    connection.heartRate$.subscribe(() => count++);
    await connect(connection);
    sensor.gatt.disconnect();
    await vi.advanceTimersByTimeAsync(6_000);
    sensor.heartRate.notify([0x00, 72]);
    expect(count).toBe(1);
  });

  it('turns ECG off before disconnecting', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    await connection.stop();
    expect(sensor.commands.at(-1)).toBe(STOP);
    expect(sensor.gatt.connected).toBe(false);
    expect(connection.phase()).toBe('idle');
    expect(connection.problem()).toBeNull();
  });

  it('warns when the sensor does not confirm that ECG stopped', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    sensor.nextStatuses.push(null);
    const stopped = connection.stop();
    await vi.advanceTimersByTimeAsync(11_000);
    await stopped;
    expect(connection.problem()).toBe('stream-may-be-running');
  });

  it('stops while waiting to reconnect, and can connect again', async () => {
    const connection = setUp(sensor.asBluetooth());
    sensor.failingConnects = 1;
    await connect(connection);
    expect(connection.phase()).toBe('reconnecting');
    await connection.stop();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(sensor.connectCount).toBe(1);

    await connect(connection);
    expect(connection.phase()).toBe('connected');
  });

  it('turns ECG off when the page closes', async () => {
    const connection = setUp(sensor.asBluetooth());
    await connect(connection);
    window.dispatchEvent(new Event('pagehide'));
    expect(sensor.commands.at(-1)).toBe(STOP);
  });

  describe('with a Verity Sense', () => {
    const PPI_FRAME = [3, ...Array<number>(9).fill(0), 72, 0x20, 0x03, 10, 0, 0];

    beforeEach(() => {
      sensor = new FakePolarSensor('Polar Sense 12345678');
    });

    it('streams heart rate and pulse intervals', async () => {
      const connection = setUp(sensor.asBluetooth());
      const readings: HeartRateMeasurement[] = [];
      const intervalsMs: number[] = [];
      connection.heartRate$.subscribe((reading) => readings.push(reading));
      connection.pulseIntervals$.subscribe((batch) =>
        intervalsMs.push(...batch.map((interval) => interval.intervalMs)),
      );
      await connect(connection);
      sensor.heartRate.notify([0x14, 72, 0x00, 0x04]);
      sensor.streamData.notify(PPI_FRAME);

      expect(connection.model()?.id).toBe('verity-sense');
      expect(connection.streamStatus()).toBe('streaming');
      expect(intervalsMs).toEqual([800]);
      expect(readings).toEqual([{ beatsPerMinute: 72, hasSkinContact: null, beatIntervalsMs: [] }]);
    });

    it('keeps the reason when the sensor refuses pulse intervals', async () => {
      sensor.nextStatuses.push(12);
      const connection = setUp(sensor.asBluetooth());
      await connect(connection);
      expect(connection.streamStatus()).toBe('unavailable');
      expect(connection.streamFailure()).toEqual({ status: 12, detail: 'status 12' });

      await connection.stop();
      expect(connection.streamFailure()).toBeNull();
    });

    describe('that Windows has not paired yet', () => {
      const notPaired = new DOMException('Not paired', 'NetworkError');

      it('starts pulse intervals on the same connection once it is paired', async () => {
        const start = sensor.streamControl.startNotifications;
        start.mockRejectedValueOnce(notPaired).mockRejectedValueOnce(notPaired);
        const connection = setUp(sensor.asBluetooth());
        let batches = 0;
        connection.pulseIntervals$.subscribe(() => batches++);
        await connect(connection);
        expect(connection.phase()).toBe('connected');
        expect(connection.streamFailure()?.detail).toBe('NetworkError: Not paired');

        await vi.advanceTimersByTimeAsync(20_100);
        expect(connection.streamStatus()).toBe('streaming');
        expect(connection.streamFailure()).toBeNull();
        expect(sensor.connectCount).toBe(1);
        sensor.streamData.notify(PPI_FRAME);
        expect(batches).toBe(1);
      });

      it('does not ask forever, and keeps heart rate', async () => {
        const start = sensor.streamControl.startNotifications;
        start.mockRejectedValue(notPaired);
        const connection = setUp(sensor.asBluetooth());
        await connect(connection);
        await vi.advanceTimersByTimeAsync(300_000);
        expect(start).toHaveBeenCalledTimes(6);
        expect(connection.phase()).toBe('connected');
      });

      it('stops and reconnects without waiting for the next attempt', async () => {
        sensor.streamControl.startNotifications.mockRejectedValue(notPaired);
        const connection = setUp(sensor.asBluetooth());
        await connect(connection);
        sensor.gatt.disconnect();
        await vi.advanceTimersByTimeAsync(1_100);
        expect(sensor.connectCount).toBe(2);
        await connection.stop();
        expect(connection.phase()).toBe('idle');
        expect(connection.problem()).toBeNull();
      });
    });

    it('does not repeat packets when the first start was not answered', async () => {
      sensor.nextStatuses.push(null);
      const connection = setUp(sensor.asBluetooth());
      let batches = 0;
      connection.pulseIntervals$.subscribe(() => batches++);
      await connect(connection);
      await vi.advanceTimersByTimeAsync(21_000);
      expect(connection.streamStatus()).toBe('streaming');
      sensor.streamData.notify(PPI_FRAME);
      expect(batches).toBe(1);
    });

    it('starts pulse intervals again after an early drop', async () => {
      const connection = setUp(sensor.asBluetooth());
      await connect(connection);
      sensor.gatt.disconnect();
      await vi.advanceTimersByTimeAsync(1_500);
      expect(connection.streamStatus()).toBe('streaming');
      expect(connection.problem()).toBeNull();
    });

    it('falls back to heart rate when the sensor keeps hanging up', async () => {
      sensor.hangsUpOnStart = true;
      const connection = setUp(sensor.asBluetooth());
      await connect(connection);
      expect(connection.problem()).toBeNull();
      await vi.advanceTimersByTimeAsync(1_100);
      expect(connection.problem()).toBe('pairing-needed');

      await vi.advanceTimersByTimeAsync(5_100);
      expect(connection.phase()).toBe('connected');
      expect(connection.streamStatus()).toBe('unavailable');
      await vi.advanceTimersByTimeAsync(60_000);
      expect(sensor.connectCount).toBe(3);
    });

    it('ends the measurement before disconnecting', async () => {
      const connection = setUp(sensor.asBluetooth());
      await connect(connection);
      await connection.stop();
      expect(sensor.commands).toEqual([START, STOP]);
      expect(connection.problem()).toBeNull();
    });
  });

  it.each([
    [new DOMException('Cancelled', 'NotFoundError'), 'no-device-chosen'],
    [new DOMException('Blocked', 'SecurityError'), 'bluetooth-failed'],
  ])('explains a failed device request: %s', async (error, problem) => {
    const bluetooth = { requestDevice: () => Promise.reject(error) } as unknown as Bluetooth;
    const connection = setUp(bluetooth);
    await connection.connect();
    expect(connection.phase()).toBe('idle');
    expect(connection.problem()).toBe(problem);
  });

  it('reports a browser without Web Bluetooth', () => {
    expect(setUp(undefined).phase()).toBe('unsupported');
  });
});
