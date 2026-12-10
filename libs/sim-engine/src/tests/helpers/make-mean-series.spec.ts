import { makeMeanSeries } from './make-mean-series.js';

describe('makeMeanSeries', () => {
  it('turns the columns into 60 s slices from 0', () => {
    const series = makeMeanSeries({
      exitCounts: [0, 2],
      wipAverages: [0.5, 1],
      leadTimesSec: [null, 40],
    });

    expect(series).toEqual([
      {
        startSec: 0,
        endSec: 60,
        exitCount: 0,
        wipAverage: 0.5,
        leadTimeAverageSec: null,
      },
      {
        startSec: 60,
        endSec: 120,
        exitCount: 2,
        wipAverage: 1,
        leadTimeAverageSec: 40,
      },
    ]);
  });

  it('ends the last slice at the given end', () => {
    const series = makeMeanSeries({
      exitCounts: [0, 2],
      wipAverages: [0.5, 1],
      leadTimesSec: [null, 40],
      endSec: 90,
    });

    expect(series[1]).toEqual({
      startSec: 60,
      endSec: 90,
      exitCount: 2,
      wipAverage: 1,
      leadTimeAverageSec: 40,
    });
  });
});
