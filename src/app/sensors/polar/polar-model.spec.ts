import { polarModelOf } from './polar-model';

describe('polarModelOf', () => {
  it.each([
    ['Polar H10 12345678', 'h10'],
    ['Polar Sense 12345678', 'verity-sense'],
    ['Polar Verity Sense 12345678', 'verity-sense'],
  ])('recognises %s', (name, id) => {
    expect(polarModelOf({ name }).id).toBe(id);
  });

  it('rejects other devices', () => {
    expect(() => polarModelOf({ name: 'Polar OH1 12345678' })).toThrow('not a supported');
    expect(() => polarModelOf({})).toThrow('not a supported');
  });
});
