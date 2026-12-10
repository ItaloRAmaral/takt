import fc from 'fast-check';
import { catchError } from '../tests/helpers/catch-error.js';
import {
  isValidTruncation,
  mserTruncation,
  toBatchMeans,
  truncationMinOf,
} from './mser.js';

describe('toBatchMeans', () => {
  it('RN-SIM-009: MSER-5 batches drop the observations that do not fill a batch at the end', () => {
    const values = [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
    ];

    const batchMeans = toBatchMeans(values);

    expect(batchMeans).toEqual([2, 7, 12]);
  });

  it('RN-SIM-009: a batch of equal observations has that value as its mean', () => {
    const batchMeans = toBatchMeans([5 / 6, 5 / 6, 5 / 6, 5 / 6, 5 / 6]);

    expect(batchMeans).toEqual([5 / 6]);
  });
});

describe('mserTruncation', () => {
  it('RN-SIM-009: MSER-5 cuts nothing from a constant series', () => {
    const batchMeans = Array<number>(20).fill(5 / 6);

    const truncatedBatchCount = mserTruncation(batchMeans);

    expect(truncatedBatchCount).toBe(0);
  });

  it.each([{ k: 3 }, { k: 14 }])(
    'RN-SIM-009: MSER-5 cuts a step without noise where it ends: $k batches',
    ({ k }) => {
      const batchMeans = [
        ...Array<number>(k).fill(10),
        ...Array<number>(20 - k).fill(0),
      ];

      const truncatedBatchCount = mserTruncation(batchMeans);

      expect(truncatedBatchCount).toBe(k);
    },
  );

  it('RN-SIM-009: MSER-5 picks the batch that leaves the smallest squared standard error', () => {
    const batchMeans = [
      6, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0,
    ];

    const truncatedBatchCount = mserTruncation(batchMeans);

    expect(truncatedBatchCount).toBe(1);
  });

  it('RN-SIM-009: MSER-5 always leaves at least 6 batches after the cut', () => {
    const batchMeans = [
      ...Array<number>(15).fill(10),
      ...Array<number>(5).fill(0),
    ];

    const truncatedBatchCount = mserTruncation(batchMeans);

    expect(truncatedBatchCount).toBe(0);
  });

  it('RN-SIM-009: MSER-5 needs more than 5 batches', () => {
    const error = catchError(() => mserTruncation([1, 2, 3, 4, 5]));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('RN-SIM-009: MSER-5 cuts nothing from any constant series', () => {
    const series = fc.record({
      batchCount: fc.integer({ min: 6, max: 400 }),
      value: fc.integer({ min: -1e6, max: 1e6 }),
    });

    fc.assert(
      fc.property(series, ({ batchCount, value }) => {
        const truncatedBatchCount = mserTruncation(
          Array<number>(batchCount).fill(value),
        );

        expect(truncatedBatchCount).toBe(0);
      }),
      { seed: 42, numRuns: 100 },
    );
  });

  it('RN-SIM-009: MSER-5 cuts any step without noise where it ends', () => {
    const steps = fc.integer({ min: 6, max: 400 }).chain((batchCount) =>
      fc.record({
        batchCount: fc.constant(batchCount),
        stepBatchCount: fc.integer({ min: 0, max: batchCount - 6 }),
        levels: fc
          .tuple(
            fc.integer({ min: -1e6, max: 1e6 }),
            fc.integer({ min: -1e6, max: 1e6 }),
          )
          .filter(([before, after]) => before !== after),
      }),
    );

    fc.assert(
      fc.property(
        steps,
        ({ batchCount, stepBatchCount, levels: [before, after] }) => {
          const truncatedBatchCount = mserTruncation([
            ...Array<number>(stepBatchCount).fill(before),
            ...Array<number>(batchCount - stepBatchCount).fill(after),
          ]);

          expect(truncatedBatchCount).toBe(stepBatchCount);
        },
      ),
      { seed: 42, numRuns: 100 },
    );
  });
});

describe('isValidTruncation', () => {
  it.each([
    { truncatedBatchCount: 7, batchCount: 20, valid: true },
    { truncatedBatchCount: 8, batchCount: 20, valid: false },
    { truncatedBatchCount: 8, batchCount: 21, valid: true },
    { truncatedBatchCount: 9, batchCount: 21, valid: false },
  ])(
    'RN-SIM-009: a cut is valid only in the first (b − 5)/2 batches: $truncatedBatchCount of $batchCount',
    ({ truncatedBatchCount, batchCount, valid }) => {
      const result = isValidTruncation(truncatedBatchCount, batchCount);

      expect(result).toBe(valid);
    },
  );
});

describe('truncationMinOf', () => {
  it('RN-SIM-009: a cut of d batches lasts 5 × d minutes', () => {
    const cutMin = truncationMinOf(3);

    expect(cutMin).toBe(15);
  });
});
