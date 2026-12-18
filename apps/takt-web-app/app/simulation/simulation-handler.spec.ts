import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { loadDemoPlant } from '../plant/load-demo-plant.js';
import { handleSimulationMessage } from './simulation-handler.js';

const DEMO_PLANT = loadDemoPlant(demoLine);

describe('handleSimulationMessage', { timeout: 30_000 }, () => {
  it('answers a run request with the run result', () => {
    const post = vi.fn();
    const request = { type: 'run', plant: DEMO_PLANT, scenarioId: 'base' };

    handleSimulationMessage(request, post);

    expect(post.mock.calls).toMatchObject([
      [
        {
          type: 'result',
          result: { scenarioId: 'base', replicationCount: 30 },
        },
      ],
    ]);
  });

  it('answers with unexpectedError when the run throws', () => {
    const post = vi.fn();
    const request = { type: 'run', plant: DEMO_PLANT, scenarioId: 'missing' };

    handleSimulationMessage(request, post);

    expect(post).toHaveBeenCalledExactlyOnceWith({ type: 'unexpectedError' });
  });

  it('answers an unknown request with unexpectedError', () => {
    const post = vi.fn();

    handleSimulationMessage({ type: 'stop' }, post);

    expect(post).toHaveBeenCalledExactlyOnceWith({ type: 'unexpectedError' });
  });
});
