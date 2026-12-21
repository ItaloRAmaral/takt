import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { run } from '@takt/sim-engine';
import { loadDemoPlant } from '../app/plant/load-demo-plant.js';
import { EXPECTED_DEMO_RUN } from './expected-demo-run.js';

describe('expected demo run', { timeout: 30_000 }, () => {
  it('RN-SIM-001: the demo plant runs to the pinned indicators in Node', () => {
    const plant = loadDemoPlant(demoLine);

    const result = run(plant, 'base', { recordLog: false });

    expect(result.engineVersion).toBe(EXPECTED_DEMO_RUN.engineVersion);
    expect(result.indicators.throughputPerHour.mean).toBe(
      EXPECTED_DEMO_RUN.throughputPerHourMean,
    );
    expect(result.indicators.wipAverage.mean).toBe(
      EXPECTED_DEMO_RUN.wipAverageMean,
    );
  });
});
