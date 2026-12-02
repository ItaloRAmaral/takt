import { readFileSync } from 'node:fs';
import path from 'node:path';
import { compilePlant } from '../model/compile-plant.js';
import { run } from '../modes/run.js';
import { testLimits } from '../tests/helpers/make-plant.js';
import { meanOverReplications } from '../tests/helpers/mean-over-replications.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import type { RunOptions } from './run-options.js';
import { simulateReplication } from './simulate-replication.js';

const options: RunOptions = { limits: testLimits, recordLog: false };

const demoLine = requireValidPlant(
  JSON.parse(
    readFileSync(
      path.join(
        import.meta.dirname,
        '../../../plant-schema/examples/demo-line.json',
      ),
      'utf8',
    ),
  ),
);

function meanThroughputPerHour(scenarioId: string): number {
  return meanOverReplications(
    compilePlant(demoLine, scenarioId, options),
    30,
    options,
    (result) => result.indicators.throughputPerHour,
  );
}

describe('demo line', { timeout: 30_000 }, () => {
  let baseThroughputPerHour = 0;

  beforeAll(() => {
    baseThroughputPerHour = meanThroughputPerHour('base');
  }, 30_000);

  it('UC-SIM-002: a faster m3 raises the mean throughput of 30 replications', () => {
    const fasterThroughputPerHour = meanThroughputPerHour('m3_faster');

    expect(fasterThroughputPerHour).toBeGreaterThan(baseThroughputPerHour);
  });

  it('UC-SIM-002: failures on m3 lower the mean throughput of 30 replications', () => {
    const failingThroughputPerHour = meanThroughputPerHour('with_failures');

    expect(failingThroughputPerHour).toBeLessThan(baseThroughputPerHour);
  });

  it.each([
    { scenarioId: 'base', bottleneckId: 'm3' },
    { scenarioId: 'm3_faster', bottleneckId: 'm4' },
  ])(
    'RN-SIM-020: in replication 0 of $scenarioId the bottleneck is $bottleneckId',
    ({ scenarioId, bottleneckId }) => {
      const compiled = compilePlant(demoLine, scenarioId, options);

      const result = requireCompleted(
        simulateReplication(compiled, 0, options),
      );

      expect(result.indicators.bottleneckId).toBe(bottleneckId);
    },
  );

  it('RN-SIM-020: the demo bottleneck m3 is distinguishable in base', () => {
    const result = run(demoLine, 'base', options);

    expect(result.indicators.bottleneck).toMatchObject({
      elementId: 'm3',
      distinguishable: true,
    });
  });

  it('RN-SIM-011: the demo base scenario warns of a high load on m3', () => {
    const result = run(demoLine, 'base', options);

    expect(result.warnings).toMatchObject([
      { code: 'HIGH_BOTTLENECK_LOAD', elementId: 'm3' },
    ]);
  });
});
