import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WEB_BLUETOOTH } from '../../shared/browser-tokens';
import { provideLanguage } from '../../testing/fixed-language';
import { FakePolarSensor } from '../../testing/fake-polar-sensor';
import { LiveMonitorPage } from './live-monitor-page';

describe('LiveMonitorPage', () => {
  let sensor: FakePolarSensor;
  let fixture: ComponentFixture<LiveMonitorPage>;
  let page: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    // jsdom has no canvas, and the drawing itself is not under test here.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    sensor = new FakePolarSensor();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideLanguage('pl'),
        { provide: WEB_BLUETOOTH, useValue: sensor.asBluetooth() },
      ],
    });
    fixture = TestBed.createComponent(LiveMonitorPage);
    page = fixture.nativeElement as HTMLElement;
    await advance(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function advance(milliseconds: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(milliseconds);
    fixture.detectChanges();
  }

  const rate = (): string => page.querySelector('app-heart-rate-display strong')?.textContent ?? '';
  const status = (): string => page.querySelector('[role=status]')?.textContent ?? '';
  const button = (): HTMLButtonElement | null =>
    page.querySelector('app-connection-controls button');

  async function goLive(): Promise<void> {
    button()?.click();
    await advance(10);
    sensor.heartRate.notify([0x10, 72, 0x00, 0x04]);
    await advance(10);
  }

  it('shows the live heart rate and beats', async () => {
    expect(rate()).toContain('brak danych');
    await goLive();
    expect(rate()).toBe('72');
    expect(status()).toContain('Na żywo');
    expect(page.querySelectorAll('circle')).toHaveLength(1);
    expect(page.textContent).toContain('Ostatni odstęp: 1000 ms');
  });

  it('shows variability once there are enough beats, and hides it when the signal is lost', async () => {
    const text = (): string => page.querySelector('app-variability-display')?.textContent ?? '';
    await goLive();
    expect(text()).toContain('Za mało danych');

    const intervals = Array.from({ length: 40 }, () => [0x00, 0x04]).flat();
    sensor.heartRate.notify([0x10, 60, ...intervals]);
    await advance(10);
    expect(text()).toContain('RMSSD0 ms');
    expect(text()).toContain('SDNN0 ms');

    await advance(5_000);
    expect(text()).toContain('Za mało danych');
  });

  it('never shows an old heart rate as live', async () => {
    await goLive();
    await advance(5_000);
    expect(rate()).toContain('brak danych');
    expect(status()).toContain('przestał wysyłać');
  });

  it('hides the heart rate without skin contact', async () => {
    await goLive();
    sensor.heartRate.notify([0x04, 72]);
    await advance(10);
    expect(rate()).toContain('brak danych');
  });

  describe('with a Verity Sense', () => {
    const PPI_HEADER = [3, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const interval = (flags: number): number[] => [72, 0x20, 0x03, 10, 0, flags];

    beforeEach(() => {
      sensor.name = 'Polar Sense 12345678';
    });

    it('shows pulse intervals instead of ECG, without those disturbed by movement', async () => {
      await goLive();
      expect(page.querySelector('app-ecg-chart')).toBeNull();
      expect(rate()).toBe('72');
      expect(page.querySelectorAll('circle')).toHaveLength(0);
      expect(status()).toContain('bez ruchu');

      sensor.streamData.notify([...PPI_HEADER, ...interval(0), ...interval(1)]);
      await advance(500);
      expect(page.querySelectorAll('circle')).toHaveLength(1);
      expect(page.textContent).toContain('Ostatni odstęp: 800 ms');
      expect(status()).toContain('Na żywo');
    });

    it('accepts heart rate that is updated every 5 seconds', async () => {
      await goLive();
      await advance(6_000);
      expect(rate()).toBe('72');
      await advance(6_000);
      expect(rate()).toContain('brak danych');
    });
  });

  it('changes the language without touching the measurement', async () => {
    await goLive();
    page.querySelector<HTMLButtonElement>('app-language-switch button')?.click();
    await advance(10);
    expect(status()).toContain('Live');
    expect(rate()).toBe('72');
    expect(page.textContent).toContain('Last interval: 1000 ms');
    expect(page.textContent).not.toMatch(/[ąćęłńśźż]/i);
    expect(sensor.connectCount).toBe(1);
  });

  it('clears the screen after stopping', async () => {
    await goLive();
    button()?.click();
    await advance(10);
    expect(button()?.textContent).toContain('Połącz czujnik');
    expect(rate()).toContain('brak danych');
    expect(page.querySelectorAll('circle')).toHaveLength(0);
  });
});
