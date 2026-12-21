import type { SimulationWorker } from './simulation-client.js';

/**
 * Starts the simulation worker in the browser, as a separate module file.
 *
 * @returns The worker.
 */
export function createBrowserWorker(): SimulationWorker {
  return new Worker(new URL('./simulation.worker.ts', import.meta.url), {
    type: 'module',
  });
}
