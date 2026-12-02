import type { ReplicationIndicators } from '../../replication/replication-result.js';
import { catchError } from './catch-error.js';
import { passesPerLeftPart, scrapShare } from './indicator-ratios.js';

const indicators: ReplicationIndicators = {
  throughputPerHour: 0,
  wipAverage: 0,
  leadTimeAverageSec: null,
  arrivalCount: 10,
  lostArrivalCount: 0,
  exitCount: 6,
  scrapCount: 2,
  reworkCount: 4,
  stations: [
    {
      elementId: 'm1',
      busyRatio: 0,
      blockedRatio: 0,
      starvedRatio: 1,
      downRatio: 0,
      activeRatio: 0,
      finishCount: 12,
      defectCount: 6,
      oee: { availability: 1, performance: 0, quality: 0.5, oee: 0 },
    },
  ],
  bottleneckId: 'm1',
  oee: { availability: 1, performance: 0, quality: 0.5, oee: 0 },
  sources: [],
};

describe('indicator ratios', () => {
  it('passesPerLeftPart divides the finishes of a station by the parts that left', () => {
    const passes = passesPerLeftPart(indicators, 'm1');

    expect(passes).toBe(1.5);
  });

  it('passesPerLeftPart refuses an unknown station', () => {
    const error = catchError(() => passesPerLeftPart(indicators, 'm9'));

    expect(error).toBeInstanceOf(Error);
  });

  it('scrapShare divides the scrapped parts by the parts that left', () => {
    const share = scrapShare(indicators);

    expect(share).toBe(0.25);
  });
});
