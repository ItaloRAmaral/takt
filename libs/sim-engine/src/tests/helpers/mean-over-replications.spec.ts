import { compilePlant } from '../../model/compile-plant.js';
import type { ResolvedRunOptions } from '../../replication/run-options.js';
import { catchError } from './catch-error.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeQualityStation,
  makeScenario,
  makeScrap,
  makeSink,
  testLimits,
} from './make-plant.js';
import { meanOverReplications } from './mean-over-replications.js';

const options: ResolvedRunOptions = { limits: testLimits, recordLog: false };

describe('meanOverReplications', () => {
  it('averages a value read from replications 0 to n − 1', () => {
    const compiled = compilePlant(
      makeLinePlant([
        makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
        makeFixedStation({ cycleSec: 5 }),
        makeSink(),
      ]),
      'base',
      options,
    );

    const mean = meanOverReplications(
      compiled,
      4,
      options,
      (result) => result.replication,
    );

    expect(mean).toBe(1.5);
  });

  it('throws when a replication deadlocks', () => {
    const compiled = compilePlant(
      makeGraphPlant(
        [
          makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
          makeQualityStation({
            id: 'm1',
            cycleSec: 5,
            defectRate: 1,
            good: 'snk1',
            rework: 'rw1',
            scrap: 'scr1',
          }),
          makeFixedStation({ id: 'rw1', cycleSec: 20 }),
          makeSink(),
          makeScrap(),
        ],
        [
          ['src1', 'm1'],
          ['m1', 'snk1'],
          ['m1', 'rw1'],
          ['m1', 'scr1'],
          ['rw1', 'm1'],
        ],
        makeScenario({ durationSec: 100 }),
      ),
      'base',
      options,
    );

    const error = catchError(() =>
      meanOverReplications(
        compiled,
        1,
        options,
        (result) => result.replication,
      ),
    );

    expect(error).toBeInstanceOf(Error);
  });
});
