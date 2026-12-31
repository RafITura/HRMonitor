import { ConnectionSnapshot, describeConnection } from './connection-message';

const LIVE: ConnectionSnapshot = {
  phase: 'connected',
  quality: 'live',
  ecgStatus: 'streaming',
  problem: null,
};

describe('describeConnection', () => {
  it('confirms a good signal', () => {
    expect(describeConnection(LIVE)).toEqual({ tone: 'good', text: 'Na żywo' });
  });

  it.each<[string, Partial<ConnectionSnapshot>, RegExp]>([
    ['lost data', { quality: 'stale' }, /przestał wysyłać/],
    ['no contact', { quality: 'no-contact' }, /Zwilż pasek/],
    ['missing ECG', { ecgStatus: 'unavailable' }, /Nie udało się włączyć EKG/],
    ['a dropped connection', { phase: 'reconnecting' }, /ponownie/],
    ['ECG left on', { phase: 'idle', problem: 'ecg-may-be-running' }, /bateria/],
    ['an unsupported browser', { phase: 'unsupported' }, /Chrome/],
  ])('warns about %s', (_, change, text) => {
    const message = describeConnection({ ...LIVE, ...change });
    expect(message.tone).toBe('warning');
    expect(message.text).toMatch(text);
  });
});
