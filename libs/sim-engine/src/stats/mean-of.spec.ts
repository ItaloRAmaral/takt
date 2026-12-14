import { catchError } from '../tests/helpers/catch-error.js';
import { meanOf, weightedMeanOf } from './mean-of.js';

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

describe('weightedMeanOf', () => {
  it('the weighted mean of equal values is that value', () => {
    const mean = weightedMeanOf([
      { value: 0.1, weight: 1 },
      { value: 0.1, weight: 1 },
      { value: 0.1, weight: 1 },
    ]);

    expect(mean).toBe(0.1);
  });

  it('the weighted mean weighs each value by its weight', () => {
    const mean = weightedMeanOf([
      { value: 10, weight: 1 },
      { value: 50, weight: 3 },
    ]);

    expect(mean).toBe(40);
  });

  it('an empty list has no weighted mean', () => {
    const error = catchError(() => weightedMeanOf([]));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });
});
