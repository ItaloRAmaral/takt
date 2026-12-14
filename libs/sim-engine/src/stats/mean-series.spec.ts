import { meanSeriesOf } from './mean-series.js';
import type { SeriesSlice } from './series.js';

const replicationA: readonly SeriesSlice[] = [
  {
    startSec: 0,
    endSec: 60,
    exitCount: 0,
    wipAverage: 1,
    leadTimeAverageSec: null,
  },
  {
    startSec: 60,
    endSec: 120,
    exitCount: 2,
    wipAverage: 3,
    leadTimeAverageSec: 40,
  },
];

const replicationB: readonly SeriesSlice[] = [
  {
    startSec: 0,
    endSec: 60,
    exitCount: 0,
    wipAverage: 2,
    leadTimeAverageSec: null,
  },
  {
    startSec: 60,
    endSec: 120,
    exitCount: 4,
    wipAverage: 4,
    leadTimeAverageSec: 40,
  },
];

describe('meanSeriesOf', () => {
  it('RN-SIM-009: the mean series averages each slice over the replications', () => {
    const series = meanSeriesOf([replicationA, replicationB]);

    expect(series).toEqual([
      {
        startSec: 0,
        endSec: 60,
        exitCount: 0,
        wipAverage: 1.5,
        leadTimeAverageSec: null,
      },
      {
        startSec: 60,
        endSec: 120,
        exitCount: 3,
        wipAverage: 3.5,
        leadTimeAverageSec: 40,
      },
    ]);
  });

  it('RN-SIM-009: the mean lead time of a slice weighs each replication by its exits', () => {
    const series = meanSeriesOf([
      [
        {
          startSec: 0,
          endSec: 60,
          exitCount: 1,
          wipAverage: 1,
          leadTimeAverageSec: 10,
        },
      ],
      [
        {
          startSec: 0,
          endSec: 60,
          exitCount: 3,
          wipAverage: 1,
          leadTimeAverageSec: 50,
        },
      ],
      [
        {
          startSec: 0,
          endSec: 60,
          exitCount: 0,
          wipAverage: 1,
          leadTimeAverageSec: null,
        },
      ],
    ]);

    expect(series[0]?.leadTimeAverageSec).toBe(40);
  });
});
