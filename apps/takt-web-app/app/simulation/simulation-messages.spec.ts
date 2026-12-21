import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { loadDemoPlant } from '../plant/load-demo-plant.js';
import { DEMO_RUN_RESULT } from '../tests/helpers/demo-run-result.js';
import {
  isSimulationRequest,
  isSimulationResponse,
} from './simulation-messages.js';

describe('simulation messages', () => {
  it('accepts a run request', () => {
    const request = {
      type: 'run',
      plant: loadDemoPlant(demoLine),
      scenarioId: 'base',
    };

    const accepted = isSimulationRequest(request);

    expect(accepted).toBe(true);
  });

  it.each([
    { data: { type: 'run', scenarioId: 'base' } },
    { data: { type: 'run', plant: null, scenarioId: 'base' } },
    { data: { type: 'run', plant: {}, scenarioId: 7 } },
    { data: { type: 'stop', plant: {}, scenarioId: 'base' } },
    { data: null },
  ])('rejects a request that is not a run request ($data)', ({ data }) => {
    const accepted = isSimulationRequest(data);

    expect(accepted).toBe(false);
  });

  it('accepts a result response', () => {
    const response = { type: 'result', result: DEMO_RUN_RESULT };

    const accepted = isSimulationResponse(response);

    expect(accepted).toBe(true);
  });

  it('accepts an unexpectedError response', () => {
    const response = { type: 'unexpectedError' };

    const accepted = isSimulationResponse(response);

    expect(accepted).toBe(true);
  });

  it.each([
    { data: null },
    { data: {} },
    { data: { type: 'result' } },
    { data: { type: 'result', result: null } },
    { data: { type: 'other' } },
  ])(
    'rejects a worker message that is not a simulation response ($data)',
    ({ data }) => {
      const accepted = isSimulationResponse(data);

      expect(accepted).toBe(false);
    },
  );
});
