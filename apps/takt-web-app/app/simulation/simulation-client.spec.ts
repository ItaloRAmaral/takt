import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { loadDemoPlant } from '../plant/load-demo-plant.js';
import { DEMO_RUN_RESULT } from '../tests/helpers/demo-run-result.js';
import {
  createSimulationClient,
  type SimulationWorker,
} from './simulation-client.js';
import type { SimulationRequest } from './simulation-messages.js';

const DEMO_PLANT = loadDemoPlant(demoLine);
const RESULT_RESPONSE = { type: 'result', result: DEMO_RUN_RESULT };

interface FakeWorker extends SimulationWorker {
  readonly requests: SimulationRequest[];
}

function makeAnsweringWorker(data: unknown): FakeWorker {
  const worker: FakeWorker = {
    requests: [],
    onmessage: null,
    onerror: null,
    postMessage: (request) => {
      worker.requests.push(request);
      worker.onmessage?.(new MessageEvent('message', { data }));
    },
  };

  return worker;
}

function makeFailingWorker(): SimulationWorker {
  const worker: SimulationWorker = {
    onmessage: null,
    onerror: null,
    postMessage: () => {
      worker.onerror?.(new Event('error') as ErrorEvent);
    },
  };

  return worker;
}

describe('simulation client', () => {
  it('sends the plant and the scenario to the worker', async () => {
    const worker = makeAnsweringWorker(RESULT_RESPONSE);
    const client = createSimulationClient(() => worker);

    await client.run(DEMO_PLANT, 'base');

    expect(worker.requests).toEqual([
      { type: 'run', plant: DEMO_PLANT, scenarioId: 'base' },
    ]);
  });

  it('resolves with the result the worker sends', async () => {
    const client = createSimulationClient(() =>
      makeAnsweringWorker(RESULT_RESPONSE),
    );

    const result = await client.run(DEMO_PLANT, 'base');

    expect(result).toBe(DEMO_RUN_RESULT);
  });

  it('rejects when the worker sends unexpectedError', async () => {
    const client = createSimulationClient(() =>
      makeAnsweringWorker({ type: 'unexpectedError' }),
    );

    const running = client.run(DEMO_PLANT, 'base');

    await expect(running).rejects.toBeInstanceOf(Error);
  });

  it('rejects when the worker sends a malformed message', async () => {
    const client = createSimulationClient(() =>
      makeAnsweringWorker({ type: 'result' }),
    );

    const running = client.run(DEMO_PLANT, 'base');

    await expect(running).rejects.toBeInstanceOf(Error);
  });

  it('rejects when the worker fails to load', async () => {
    const client = createSimulationClient(() => makeFailingWorker());

    const running = client.run(DEMO_PLANT, 'base');

    await expect(running).rejects.toBeInstanceOf(Error);
  });

  it('creates the worker once for two runs', async () => {
    const createWorker = vi.fn(() => makeAnsweringWorker(RESULT_RESPONSE));
    const client = createSimulationClient(createWorker);
    await client.run(DEMO_PLANT, 'base');

    await client.run(DEMO_PLANT, 'base');

    expect(createWorker).toHaveBeenCalledTimes(1);
  });

  it('creates a new worker after the worker fails', async () => {
    const createWorker = vi
      .fn<() => SimulationWorker>()
      .mockReturnValueOnce(makeFailingWorker())
      .mockReturnValueOnce(makeAnsweringWorker(RESULT_RESPONSE));
    const client = createSimulationClient(createWorker);
    await client.run(DEMO_PLANT, 'base').catch(() => undefined);

    const result = await client.run(DEMO_PLANT, 'base');

    expect(result).toBe(DEMO_RUN_RESULT);
  });
});
