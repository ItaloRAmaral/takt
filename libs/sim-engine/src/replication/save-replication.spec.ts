import type { Plant } from '@takt/plant-schema';
import { run } from '../modes/run.js';
import {
  makeFixedSource,
  makeFixedStation,
  makeLinePlant,
  makeScenario,
  makeSink,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { fullPlant } from '../tests/helpers/test-plants.js';
import type { RunOptions } from './run-options.js';

const options: RunOptions = { limits: testLimits, recordLog: false };

const fixedLine: Plant = requireValidPlant(
  makeLinePlant(
    [
      makeFixedSource({ intervalSec: 70, queueCapacity: 10 }),
      makeFixedStation({ id: 'm1', cycleSec: 50 }),
      makeFixedStation({ id: 'm2', cycleSec: 55 }),
      makeSink(),
    ],
    makeScenario({ durationSec: 28_800, replicationCount: 5 }),
  ),
);

describe('saveReplication', () => {
  it('RN-SIM-007: a shift saves its parts, its pending events and its streams', () => {
    const result = run(fixedLine, 'base', options);

    expect(result.savedState.replications[0]).toMatchObject({
      parts: [
        { partId: 410, arrivalSec: 28_700 },
        { partId: 411, arrivalSec: 28_770 },
      ],
      nextPartId: 412,
      events: [
        { kind: 'finishProcessing', elementIndex: 2, tSec: 28_805 },
        { kind: 'arrival', elementIndex: 0, tSec: 28_840 },
        { kind: 'finishProcessing', elementIndex: 1, tSec: 28_820 },
      ],
      streams: [
        { key: 'src1:interarrival' },
        { key: 'm1:cycle' },
        { key: 'm2:cycle' },
        { key: 'm1:defect' },
        { key: 'm2:defect' },
      ],
    });
  });

  it('RN-SIM-007: the saved state survives JSON', () => {
    const plant = requireValidPlant({
      ...fullPlant,
      scenarios: [makeScenario({ durationSec: 3600, replicationCount: 5 })],
    });
    const { savedState } = run(plant, 'base', options);

    const parsed: unknown = JSON.parse(JSON.stringify(savedState));

    expect(parsed).toStrictEqual(savedState);
  });
});
