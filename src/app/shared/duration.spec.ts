import { formatDuration } from './duration';

describe('formatDuration', () => {
  it.each([
    [-5, '0:00'],
    [59_999, '0:59'],
    [123_000, '2:03'],
    [3_723_000, '1:02:03'],
  ])('formats %i ms as %s', (milliseconds, text) => {
    expect(formatDuration(milliseconds)).toBe(text);
  });
});
