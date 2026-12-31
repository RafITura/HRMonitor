import { TimeoutError } from 'rxjs';
import { CommandRefusedError, toStreamFailure } from './stream-failure';

describe('toStreamFailure', () => {
  it.each([
    [new CommandRefusedError('start ppi', 12), { status: 12, detail: 'status 12' }],
    [new TimeoutError(), { status: null, detail: 'timeout' }],
    [
      new DOMException('GATT operation failed', 'NetworkError'),
      { status: null, detail: 'NetworkError: GATT operation failed' },
    ],
    ['odd', { status: null, detail: 'odd' }],
  ])('keeps the reason of %s', (error, failure) => {
    expect(toStreamFailure(error)).toEqual(failure);
  });
});
