import { estimateMean } from './estimate.js';

describe('estimateMean', () => {
  it.each([
    {
      values: [1, 2, 3, 4, 5],
      estimate: { mean: 3, halfWidth: 1.9632431614775576, count: 5 },
    },
    {
      values: [null, null],
      estimate: { mean: null, halfWidth: null, count: 0 },
    },
    { values: [7], estimate: { mean: 7, halfWidth: null, count: 1 } },
    {
      values: [2, 2, 2, 2, 2],
      estimate: { mean: 2, halfWidth: 0, count: 5 },
    },
    {
      values: [1, null, 3],
      estimate: { mean: 2, halfWidth: 12.706204736174705, count: 2 },
    },
    {
      values: [0.1, 0.1, 0.1],
      estimate: { mean: 0.1, halfWidth: 0, count: 3 },
    },
  ])('RN-SIM-003: estimates $values', ({ values, estimate }) => {
    const result = estimateMean(values);

    expect(result).toEqual(estimate);
  });

  it('RN-SIM-003: keeps precision for large values', () => {
    const result = estimateMean([1e9 + 1, 1e9 + 2, 1e9 + 4]);

    expect(result).toEqual({
      mean: 1000000002.3333334,
      halfWidth: 3.794583033596763,
      count: 3,
    });
  });
});
