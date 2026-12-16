import { server } from 'vitest/browser';
import { requireValidPlant } from '../../src/tests/helpers/require-valid-plant.js';
import { expectedSteps } from './expected-steps.js';
import { countSteps, measureLimits } from './measure-limits.js';

it('records the steps, the time and the bytes of the reference runs', async () => {
  const demoPlant = requireValidPlant(
    JSON.parse(
      await server.commands.readFile('../plant-schema/examples/demo-line.json'),
    ),
  );
  const measurement = measureLimits(
    `${server.browser}-${server.platform}`,
    navigator.userAgent,
    demoPlant,
    () => performance.now(),
  );

  await server.commands.writeFile(
    `test-output/limits-measurement/${measurement.environment}.json`,
    JSON.stringify(measurement),
  );

  expect(countSteps(measurement)).toEqual(expectedSteps);
});
