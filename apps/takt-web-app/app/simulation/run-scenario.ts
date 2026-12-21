import type { AppStore } from '../store/app-store.js';
import type { SimulationClient } from './simulation-client.js';

/**
 * Runs a scenario of the plant in the store and keeps where the run is; does
 * nothing while another run is going.
 *
 * @param store - The app store.
 * @param client - Runs the scenario.
 * @param scenarioId - The scenario to run.
 */
export async function runScenario(
  store: AppStore,
  client: SimulationClient,
  scenarioId: string,
): Promise<void> {
  const { plant, run, runStarted, runFinished, runFailed } = store.getState();

  if (run.status === 'running') {
    return;
  }

  runStarted();

  try {
    runFinished(await client.run(plant, scenarioId));
  } catch {
    runFailed();
  }
}
