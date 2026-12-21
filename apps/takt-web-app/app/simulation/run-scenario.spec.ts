import { DEMO_RUN_RESULT } from '../tests/helpers/demo-run-result.js';
import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { runScenario } from './run-scenario.js';

describe('runScenario', () => {
  it('marks the run as done with the result', async () => {
    const store = makeAppStore();
    const client = { run: vi.fn().mockResolvedValue(DEMO_RUN_RESULT) };

    await runScenario(store, client, 'base');

    expect(store.getState().run).toEqual({
      status: 'done',
      result: DEMO_RUN_RESULT,
    });
  });

  it('runs the scenario on the plant of the store', async () => {
    const store = makeAppStore();
    const client = { run: vi.fn().mockResolvedValue(DEMO_RUN_RESULT) };

    await runScenario(store, client, 'base');

    expect(client.run).toHaveBeenCalledExactlyOnceWith(
      store.getState().plant,
      'base',
    );
  });

  it('marks the run as failed when the client rejects', async () => {
    const store = makeAppStore();
    const client = { run: vi.fn().mockRejectedValue(new Error('failure')) };

    await runScenario(store, client, 'base');

    expect(store.getState().run).toEqual({ status: 'failed' });
  });

  it('does not start a second run while one is running', async () => {
    const store = makeAppStore();
    const client = { run: vi.fn(() => new Promise<never>(() => undefined)) };
    void runScenario(store, client, 'base');

    await runScenario(store, client, 'base');

    expect(client.run).toHaveBeenCalledTimes(1);
  });

  it('UC-SIM-005: runs again after a failed run', async () => {
    const store = makeAppStore();
    store.getState().runFailed();
    const client = { run: vi.fn().mockResolvedValue(DEMO_RUN_RESULT) };

    await runScenario(store, client, 'base');

    expect(store.getState().run).toEqual({
      status: 'done',
      result: DEMO_RUN_RESULT,
    });
  });
});
