import { startStepRun } from '../../modes/step-run.js';
import { advanceToEach, stepToEnd } from './advance-step-run.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makeScenario,
  makeSink,
  testLimits,
} from './make-plant.js';

const line = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
    makeFixedStation({ cycleSec: 50 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 150 }),
);

describe('advanceToEach', () => {
  it('advances to each instant in order', () => {
    const stepRun = startStepRun(line, 'base', { limits: testLimits });

    const segments = advanceToEach(stepRun, [60, 90, 150]);

    expect(segments.map(({ tSec, outcome }) => ({ tSec, outcome }))).toEqual([
      { tSec: 60, outcome: 'running' },
      { tSec: 90, outcome: 'running' },
      { tSec: 150, outcome: 'completed' },
    ]);
  });
});

describe('stepToEnd', () => {
  it('steps until the replication is no longer running', () => {
    const stepRun = startStepRun(line, 'base', { limits: testLimits });

    const segments = stepToEnd(stepRun);

    expect(segments.map(({ tSec, outcome }) => ({ tSec, outcome }))).toEqual([
      { tSec: 60, outcome: 'running' },
      { tSec: 110, outcome: 'running' },
      { tSec: 120, outcome: 'running' },
      { tSec: 150, outcome: 'completed' },
    ]);
  });
});
