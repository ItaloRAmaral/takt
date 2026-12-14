import { makeMeanSeries } from '../tests/helpers/make-mean-series.js';
import { cutsOf, suggestedWarmupMinOf } from './warmup-cuts.js';

const oneExitPerSlice = Array<number>(100).fill(1);

const emptyLine = Array<number>(100).fill(0);

const leadTimeOf50Sec = Array<number>(100).fill(50);

describe('cutsOf', () => {
  it('RN-SIM-009: each indicator gets its own MSER-5 cut, in minutes', () => {
    const series = makeMeanSeries({
      exitCounts: [...Array<number>(15).fill(2), ...Array<number>(85).fill(1)],
      wipAverages: [
        ...Array<number>(10).fill(10),
        ...Array<number>(90).fill(0),
      ],
      leadTimesSec: leadTimeOf50Sec,
    });

    const cuts = cutsOf(series);

    expect(cuts).toEqual({
      throughput: { status: 'valid', cutMin: 15 },
      wip: { status: 'valid', cutMin: 10 },
      leadTime: { status: 'valid', cutMin: 0 },
    });
  });

  it.each([
    { slices: 35, expected: { status: 'valid', cutMin: 35 } },
    { slices: 40, expected: { status: 'invalid' } },
  ])(
    'RN-SIM-009: a cut past the first (b − 5)/2 batches is invalid: $slices slices',
    ({ slices, expected }) => {
      const series = makeMeanSeries({
        exitCounts: oneExitPerSlice,
        wipAverages: [
          ...Array<number>(slices).fill(10),
          ...Array<number>(100 - slices).fill(0),
        ],
        leadTimesSec: leadTimeOf50Sec,
      });

      const cuts = cutsOf(series);

      expect(cuts.wip).toEqual(expected);
    },
  );

  it('RN-SIM-009: a lead time batch weighs each slice by its exits', () => {
    const series = makeMeanSeries({
      exitCounts: [1, 3, 1, 1, 1, ...Array<number>(95).fill(1)],
      wipAverages: emptyLine,
      leadTimesSec: [10, 50, 40, 40, 40, ...Array<number>(95).fill(40)],
    });

    const cuts = cutsOf(series);

    expect(cuts.leadTime).toEqual({ status: 'valid', cutMin: 0 });
  });

  it.each([
    { slices: 5, cutMin: 5 },
    { slices: 25, cutMin: 25 },
  ])(
    'RN-SIM-009: the batches before the first exit count in the lead time cut: $slices slices',
    ({ slices, cutMin }) => {
      const series = makeMeanSeries({
        exitCounts: [
          ...Array<number>(slices).fill(0),
          ...Array<number>(100 - slices).fill(1),
        ],
        wipAverages: emptyLine,
        leadTimesSec: [
          ...Array<null>(slices).fill(null),
          ...Array<number>(100 - slices).fill(50),
        ],
      });

      const cuts = cutsOf(series);

      expect(cuts.leadTime).toEqual({ status: 'valid', cutMin });
    },
  );

  it('RN-SIM-009: lead time whose first exit comes in the second half is invalid', () => {
    const series = makeMeanSeries({
      exitCounts: [...Array<number>(40).fill(0), ...Array<number>(60).fill(1)],
      wipAverages: emptyLine,
      leadTimesSec: [
        ...Array<null>(40).fill(null),
        ...Array<number>(60).fill(50),
      ],
    });

    const cuts = cutsOf(series);

    expect(cuts.leadTime).toEqual({ status: 'invalid' });
  });

  it('RN-SIM-009: lead time whose first exit comes in the last 5 batches is invalid', () => {
    const series = makeMeanSeries({
      exitCounts: [...Array<number>(80).fill(0), ...Array<number>(20).fill(1)],
      wipAverages: emptyLine,
      leadTimesSec: [
        ...Array<null>(80).fill(null),
        ...Array<number>(20).fill(50),
      ],
    });

    const cuts = cutsOf(series);

    expect(cuts.leadTime).toEqual({ status: 'invalid' });
  });

  it('RN-SIM-009: lead time is invalid when its cut after the first exit passes the first (b − 5)/2 batches', () => {
    const series = makeMeanSeries({
      exitCounts: [...Array<number>(10).fill(0), ...Array<number>(90).fill(1)],
      wipAverages: emptyLine,
      leadTimesSec: [
        ...Array<null>(10).fill(null),
        ...Array<number>(40).fill(100),
        ...Array<number>(50).fill(50),
      ],
    });

    const cuts = cutsOf(series);

    expect(cuts.leadTime).toEqual({ status: 'invalid' });
  });

  it('RN-SIM-009: lead time has no cut when no part leaves', () => {
    const series = makeMeanSeries({
      exitCounts: emptyLine,
      wipAverages: emptyLine,
      leadTimesSec: Array<null>(100).fill(null),
    });

    const cuts = cutsOf(series);

    expect(cuts).toEqual({
      throughput: { status: 'valid', cutMin: 0 },
      wip: { status: 'valid', cutMin: 0 },
      leadTime: { status: 'noData' },
    });
  });

  it('RN-SIM-009: lead time has no cut when a batch after the first exit has none', () => {
    const series = makeMeanSeries({
      exitCounts: [
        ...Array<number>(50).fill(1),
        ...Array<number>(5).fill(0),
        ...Array<number>(45).fill(1),
      ],
      wipAverages: emptyLine,
      leadTimesSec: [
        ...Array<number>(50).fill(50),
        ...Array<null>(5).fill(null),
        ...Array<number>(45).fill(50),
      ],
    });

    const cuts = cutsOf(series);

    expect(cuts.leadTime).toEqual({ status: 'noData' });
  });
});

describe('suggestedWarmupMinOf', () => {
  it.each([
    { leadTime: { status: 'valid', cutMin: 40 } as const, warmupMin: 40 },
    { leadTime: { status: 'noData' } as const, warmupMin: 25 },
    { leadTime: { status: 'invalid' } as const, warmupMin: null },
  ])(
    'RN-SIM-009: the suggestion is the largest valid cut, with a lead time $leadTime.status',
    ({ leadTime, warmupMin }) => {
      const suggestion = suggestedWarmupMinOf({
        throughput: { status: 'valid', cutMin: 10 },
        wip: { status: 'valid', cutMin: 25 },
        leadTime,
      });

      expect(suggestion).toBe(warmupMin);
    },
  );

  it.each([
    {
      indicator: 'throughput',
      throughput: { status: 'invalid' } as const,
      wip: { status: 'valid', cutMin: 25 } as const,
    },
    {
      indicator: 'WIP',
      throughput: { status: 'valid', cutMin: 10 } as const,
      wip: { status: 'invalid' } as const,
    },
  ])(
    'RN-SIM-009: an invalid $indicator cut leaves no suggestion',
    ({ throughput, wip }) => {
      const suggestion = suggestedWarmupMinOf({
        throughput,
        wip,
        leadTime: { status: 'valid', cutMin: 0 },
      });

      expect(suggestion).toBeNull();
    },
  );
});
