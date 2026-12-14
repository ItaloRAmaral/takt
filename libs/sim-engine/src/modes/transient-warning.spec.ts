import { makeMeanSeries } from '../tests/helpers/make-mean-series.js';
import { transientWarningsOf } from './transient-warning.js';

describe('transientWarningsOf', () => {
  it.each([
    { emptySlices: 10, warnings: [] },
    {
      emptySlices: 20,
      warnings: [
        { code: 'LONG_TRANSIENT', wipAverage: 8, secondHalfWipAverage: 10 },
      ],
    },
  ])(
    'RN-SIM-011: a shift warns when its WIP falls more than 10% below its second half: $emptySlices empty slices',
    ({ emptySlices, warnings }) => {
      const replication = makeMeanSeries({
        exitCounts: Array<number>(100).fill(1),
        wipAverages: [
          ...Array<number>(emptySlices).fill(0),
          ...Array<number>(100 - emptySlices).fill(10),
        ],
        leadTimesSec: Array<number>(100).fill(50),
      });

      const result = transientWarningsOf([
        replication,
        replication,
        replication,
        replication,
        replication,
      ]);

      expect(result).toEqual(warnings);
    },
  );

  it('RN-SIM-011: a deficit within the noise of the replications does not warn', () => {
    const low = makeMeanSeries({
      exitCounts: [1, 1],
      wipAverages: [2, 10],
      leadTimesSec: [50, 50],
    });
    const high = makeMeanSeries({
      exitCounts: [1, 1],
      wipAverages: [14, 10],
      leadTimesSec: [50, 50],
    });

    const result = transientWarningsOf([low, high, low, high, low]);

    expect(result).toEqual([]);
  });

  it('RN-SIM-011: a single replication has no interval and does not warn', () => {
    const replication = makeMeanSeries({
      exitCounts: [0, 1],
      wipAverages: [0, 10],
      leadTimesSec: [null, 50],
    });

    const result = transientWarningsOf([replication]);

    expect(result).toEqual([]);
  });

  it('RN-SIM-011: an empty shift does not warn', () => {
    const replication = makeMeanSeries({
      exitCounts: Array<number>(100).fill(0),
      wipAverages: Array<number>(100).fill(0),
      leadTimesSec: Array<null>(100).fill(null),
    });

    const result = transientWarningsOf([
      replication,
      replication,
      replication,
      replication,
      replication,
    ]);

    expect(result).toEqual([]);
  });

  it('RN-SIM-011: a shift with fewer than 2 whole minutes does not warn', () => {
    const replication = makeMeanSeries({
      exitCounts: [0, 1],
      wipAverages: [0, 10],
      leadTimesSec: [null, 50],
      endSec: 90,
    });

    const result = transientWarningsOf([
      replication,
      replication,
      replication,
      replication,
      replication,
    ]);

    expect(result).toEqual([]);
  });

  it('RN-SIM-011: a shift of 2 whole minutes may warn', () => {
    const replication = makeMeanSeries({
      exitCounts: [0, 1],
      wipAverages: [0, 10],
      leadTimesSec: [null, 50],
    });

    const result = transientWarningsOf([
      replication,
      replication,
      replication,
      replication,
      replication,
    ]);

    expect(result).toEqual([
      { code: 'LONG_TRANSIENT', wipAverage: 5, secondHalfWipAverage: 10 },
    ]);
  });

  it('RN-SIM-011: a last slice shorter than a minute does not count', () => {
    const replication = makeMeanSeries({
      exitCounts: [1, 1, 1],
      wipAverages: [10, 10, 100],
      leadTimesSec: [50, 50, 50],
      endSec: 150,
    });

    const result = transientWarningsOf([
      replication,
      replication,
      replication,
      replication,
      replication,
    ]);

    expect(result).toEqual([]);
  });

  it('RN-SIM-011: the second half of an odd shift is its last ⌊n/2⌋ minutes', () => {
    const replication = makeMeanSeries({
      exitCounts: [0, 1, 1],
      wipAverages: [0, 6, 10],
      leadTimesSec: [null, 50, 50],
    });

    const result = transientWarningsOf([
      replication,
      replication,
      replication,
      replication,
      replication,
    ]);

    expect(result).toEqual([
      {
        code: 'LONG_TRANSIENT',
        wipAverage: 16 / 3,
        secondHalfWipAverage: 10,
      },
    ]);
  });
});
