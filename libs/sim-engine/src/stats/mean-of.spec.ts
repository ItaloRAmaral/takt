import { catchError } from '../tests/helpers/catch-error.js';
import { meanOf } from './mean-of.js';

describe('meanOf', () => {
  it('the mean of equal values is that value', () => {
    const mean = meanOf([0.1, 0.1, 0.1]);

    expect(mean).toBe(0.1);
  });

  it('the mean of different values is their sum over their count', () => {
    const mean = meanOf([1, 2, 6]);

    expect(mean).toBe(3);
  });

  it('an empty list has no mean', () => {
    const error = catchError(() => meanOf([]));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });
});
