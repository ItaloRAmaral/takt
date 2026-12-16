import { compilePlant } from '../model/compile-plant.js';
import type { ResolvedRunOptions } from './run-options.js';
import { takeRecordedEvents } from './run-state.js';
import { advanceBefore, startReplication } from './simulate-replication.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makeScenario,
  makeSink,
  testLimits,
} from '../tests/helpers/make-plant.js';

const line = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 50 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 600 }),
);

describe('takeRecordedEvents', () => {
  it('takes the events logged since the last call and empties the log', () => {
    const options: ResolvedRunOptions = { limits: testLimits, recordLog: true };
    const run = startReplication(
      compilePlant(line, 'base', options),
      0,
      options,
    );
    advanceBefore(run, 61);
    takeRecordedEvents(run);
    advanceBefore(run, 111);

    const events = takeRecordedEvents(run);

    expect(events).toEqual([
      {
        tSec: 110,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 110, type: 'move', partId: 1, fromId: 'm1', toId: 'snk1' },
    ]);
  });

  it('gives no events for a run that records no log', () => {
    const options: ResolvedRunOptions = {
      limits: testLimits,
      recordLog: false,
    };
    const run = startReplication(
      compilePlant(line, 'base', options),
      0,
      options,
    );
    advanceBefore(run, 111);

    const events = takeRecordedEvents(run);

    expect(events).toEqual([]);
  });
});
