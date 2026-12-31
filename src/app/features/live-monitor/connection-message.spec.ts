import { ConnectionSnapshot, describeConnection } from './connection-message';

const LIVE: ConnectionSnapshot = {
  phase: 'connected',
  quality: 'live',
  modelId: 'h10',
  streamStatus: 'streaming',
  streamFailure: null,
  hasRecentBeats: true,
  problem: null,
};

const OPTICAL: Partial<ConnectionSnapshot> = { modelId: 'verity-sense' };

describe('describeConnection', () => {
  it('confirms a good signal', () => {
    expect(describeConnection(LIVE)).toEqual({ tone: 'good', text: 'Na żywo' });
  });

  it.each([
    [{ status: 13, detail: 'status 13' }, /z ładowarki/],
    [{ status: 12, detail: 'status 12' }, /innym trybie/],
    [{ status: 3, detail: 'status 3' }, /zaktualizuj/],
    [{ status: null, detail: 'timeout' }, /zaakceptuj parowanie/],
  ])('explains why pulse intervals did not start: %o', (streamFailure, advice) => {
    const { text } = describeConnection({
      ...LIVE,
      ...OPTICAL,
      streamStatus: 'unavailable',
      streamFailure,
    });
    expect(text).toMatch(advice);
    expect(text).toContain(`(${streamFailure.detail})`);
  });

  it('asks to keep still until pulse intervals arrive', () => {
    const waiting = describeConnection({ ...LIVE, ...OPTICAL, hasRecentBeats: false });
    expect(waiting.tone).toBe('info');
    expect(waiting.text).toMatch(/bez ruchu/);
    expect(describeConnection({ ...LIVE, ...OPTICAL }).text).toBe('Na żywo');
  });

  it.each<[string, Partial<ConnectionSnapshot>, RegExp]>([
    ['lost data', { quality: 'stale' }, /przestał wysyłać/],
    ['no contact', { quality: 'no-contact' }, /Zwilż pasek/],
    ['missing ECG', { streamStatus: 'unavailable' }, /bez EKG/],
    ['no contact with an optical sensor', { ...OPTICAL, quality: 'no-contact' }, /na ramieniu/],
    ['missing pulse intervals', { ...OPTICAL, streamStatus: 'unavailable' }, /bez odstępów/],
    [
      'an optical sensor that hangs up',
      { ...OPTICAL, phase: 'reconnecting', problem: 'pairing-needed' },
      /Sparuj go/,
    ],
    [
      'an optical sensor that refuses intervals',
      { ...OPTICAL, streamStatus: 'unavailable', problem: 'pairing-needed' },
      /odmawia odstępów/,
    ],
    ['a dropped connection', { phase: 'reconnecting' }, /ponownie/],
    ['a refused connection', { phase: 'reconnecting', problem: 'pairing-needed' }, /parowanie/],
    ['ECG left on', { phase: 'idle', problem: 'stream-may-be-running' }, /bateria/],
    ['an unsupported browser', { phase: 'unsupported' }, /Chrome/],
  ])('warns about %s', (_, change, text) => {
    const message = describeConnection({ ...LIVE, ...change });
    expect(message.tone).toBe('warning');
    expect(message.text).toMatch(text);
  });
});
