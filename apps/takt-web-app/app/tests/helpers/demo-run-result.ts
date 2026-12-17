import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { run, type RunResult } from '@takt/sim-engine';
import { loadDemoPlant } from '../../plant/load-demo-plant.js';

/** The run of the base scenario of the demo plant, made once per test file. */
export const DEMO_RUN_RESULT: RunResult = run(loadDemoPlant(demoLine), 'base', {
  recordLog: false,
});
