import { compilePlant } from '../model/compile-plant.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makeScenario,
  makeSink,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { simulateReplications } from './simulate-replications.js';

const logged = { limits: testLimits, recordLog: true };

describe('simulateReplications', () => {
  it('only the first replication given records the log', () => {
    const compiled = compilePlant(
      makeLinePlant(
        [
          makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
          makeFixedStation({ cycleSec: 50 }),
          makeSink(),
        ],
        makeScenario({ durationSec: 300 }),
      ),
      'base',
      logged,
    );

    const replications = simulateReplications(compiled, [100, 101], logged);

    expect(replications[0]?.log).not.toBeNull();
    expect(replications[1]?.log).toBeNull();
  });
});
