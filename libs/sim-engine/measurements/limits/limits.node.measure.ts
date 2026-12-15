import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { requireValidPlant } from '../../src/tests/helpers/require-valid-plant.js';
import { expectedSteps } from './expected-steps.js';
import { countSteps, measureLimits } from './measure-limits.js';

const outputFolder = path.resolve(
  import.meta.dirname,
  '../../test-output/limits-measurement',
);
const demoPlantPath = path.resolve(
  import.meta.dirname,
  '../../../plant-schema/examples/demo-line.json',
);

it('records the steps, the time and the bytes of the reference runs', () => {
  const measurement = measureLimits(
    `node-${process.platform}`,
    `Node ${process.version}, V8 ${process.versions.v8}`,
    requireValidPlant(JSON.parse(readFileSync(demoPlantPath, 'utf8'))),
    () => performance.now(),
  );

  mkdirSync(outputFolder, { recursive: true });
  writeFileSync(
    path.join(outputFolder, `${measurement.environment}.json`),
    JSON.stringify(measurement),
  );

  expect(countSteps(measurement)).toEqual(expectedSteps);
});
