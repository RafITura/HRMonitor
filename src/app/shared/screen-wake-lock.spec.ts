import { TestBed } from '@angular/core/testing';
import { SCREEN_WAKE_LOCK } from './browser-tokens';
import { ScreenWakeLock } from './screen-wake-lock';

describe('ScreenWakeLock', () => {
  const release = vi.fn(async () => undefined);
  const request = vi.fn(async () => ({ release }));

  function setUp(): ScreenWakeLock {
    TestBed.configureTestingModule({
      providers: [{ provide: SCREEN_WAKE_LOCK, useValue: { request } }],
    });
    return TestBed.inject(ScreenWakeLock);
  }

  beforeEach(() => vi.clearAllMocks());

  it('asks again when the page becomes visible, until disabled', async () => {
    const wakeLock = setUp();
    await wakeLock.enable();
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));

    await wakeLock.disable();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(request).toHaveBeenCalledTimes(2);
    expect(release).toHaveBeenCalled();
  });

  it('keeps working when the browser refuses', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    request.mockRejectedValueOnce(new Error('Low battery'));
    await expect(setUp().enable()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
