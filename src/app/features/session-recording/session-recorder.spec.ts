import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { PolarConnection } from '../../sensors/polar/polar-connection';
import { INDEXED_DB, WEB_BLUETOOTH } from '../../shared/browser-tokens';
import { FakePolarSensor } from '../../testing/fake-polar-sensor';
import { SessionDatabase } from './session-database';
import { SAVE_INTERVAL_MS, SessionRecorder } from './session-recorder';

const START_MS = Date.UTC(2027, 0, 1, 12);
const ECG_FRAME = [...Array<number>(10).fill(0), 0xff, 0xff, 0xff];

describe('SessionRecorder', () => {
  let sensor: FakePolarSensor;
  let connection: PolarConnection;
  let database: SessionDatabase;
  let recorder: SessionRecorder;

  beforeEach(async () => {
    vi.useFakeTimers({ now: START_MS });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    sensor = new FakePolarSensor();
    TestBed.configureTestingModule({
      providers: [
        { provide: WEB_BLUETOOTH, useValue: sensor.asBluetooth() },
        { provide: INDEXED_DB, useValue: new IDBFactory() },
      ],
    });
    connection = TestBed.inject(PolarConnection);
    database = TestBed.inject(SessionDatabase);
    recorder = TestBed.inject(SessionRecorder);
    void connection.connect();
    await advance(100);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function advance(milliseconds: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(milliseconds);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(50);
  }

  async function settle<T>(work: Promise<T>): Promise<T> {
    await advance(50);
    return work;
  }

  it('saves heart rate, intervals and ECG', async () => {
    await settle(recorder.start());
    expect(recorder.state()).toBe('recording');
    sensor.heartRate.notify([0x10, 60, 0x00, 0x04]);
    sensor.heartRate.notify([0x00, 70]);
    sensor.streamData.notify(ECG_FRAME);
    await settle(recorder.finish());

    expect(recorder.state()).toBe('idle');
    const [session] = await settle(database.list());
    expect(session.averageBeatsPerMinute).toBe(65);
    expect(session.hasEcg).toBe(true);
    expect(session.endedAtMs).toBeGreaterThan(session.startedAtMs);

    const chunks = await settle(database.readChunks(session.id));
    const readings = chunks.flatMap((chunk) => chunk.heartRate);
    expect(readings.map((reading) => reading.beatIntervalsMs)).toEqual([[1000], []]);
    expect([...chunks.flatMap((chunk) => chunk.ecg)[0].microvolts]).toEqual([-1]);
    expect(chunks.flatMap((chunk) => chunk.events).map((event) => event.type)).toEqual([
      'started',
      'finished',
    ]);
  });

  it('saves the sensor model and pulse intervals', async () => {
    await settle(connection.stop());
    sensor.name = 'Polar Sense 12345678';
    void connection.connect();
    await advance(100);
    await settle(recorder.start());
    sensor.streamData.notify([3, ...Array<number>(9).fill(0), 72, 0x20, 0x03, 10, 0, 1]);
    await settle(recorder.finish());

    const [session] = await settle(database.list());
    expect(session.modelId).toBe('verity-sense');
    const chunks = await settle(database.readChunks(session.id));
    const batches = chunks.flatMap((chunk) => chunk.pulseIntervals ?? []);
    expect(batches.flatMap((batch) => batch.intervals)).toEqual([
      { intervalMs: 800, errorEstimateMs: 10, hasMovement: true },
    ]);
  });

  it('saves while recording, so that a crash loses little', async () => {
    await settle(recorder.start());
    sensor.heartRate.notify([0x00, 60]);
    await advance(SAVE_INTERVAL_MS);
    const [session] = await settle(database.list());
    expect(session.endedAtMs).toBeNull();
    expect(session.averageBeatsPerMinute).toBe(60);
  });

  it('saves at once when the page is hidden', async () => {
    await settle(recorder.start());
    sensor.heartRate.notify([0x00, 60]);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    const [session] = await settle(database.list());
    expect(session.averageBeatsPerMinute).toBe(60);
  });

  it('keeps one session across a dropped connection and marks the gap', async () => {
    await settle(recorder.start());
    await advance(11_000);
    sensor.gatt.disconnect();
    await advance(10);
    expect(recorder.state()).toBe('recording');
    await advance(2_000);
    expect(connection.phase()).toBe('connected');
    await settle(recorder.finish());

    const sessions = await settle(database.list());
    expect(sessions).toHaveLength(1);
    const chunks = await settle(database.readChunks(sessions[0].id));
    expect(chunks.flatMap((chunk) => chunk.events).map((event) => event.type)).toEqual([
      'started',
      'connection-lost',
      'connection-restored',
      'finished',
    ]);
  });

  it('finishes when the sensor is stopped', async () => {
    await settle(recorder.start());
    await settle(connection.stop());
    await advance(50);
    expect(recorder.state()).toBe('idle');
    const [session] = await settle(database.list());
    expect(session.endedAtMs).not.toBeNull();
  });

  it('does not record without a connection', async () => {
    await settle(connection.stop());
    await settle(recorder.start());
    expect(recorder.state()).toBe('idle');
    expect(await settle(database.list())).toEqual([]);
  });

  it.each([
    [new DOMException('Full', 'QuotaExceededError'), 'storage-full'],
    [new Error('Broken'), 'storage-failed'],
  ])('stops and explains a failed save: %s', async (error, problem) => {
    await settle(recorder.start());
    vi.spyOn(database, 'save').mockRejectedValue(error);
    await advance(SAVE_INTERVAL_MS);
    expect(recorder.state()).toBe('idle');
    expect(recorder.problem()).toBe(problem);
    expect(connection.phase()).toBe('connected');
  });
});
