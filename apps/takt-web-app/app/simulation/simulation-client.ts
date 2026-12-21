import type { Plant } from '@takt/plant-schema';
import type { RunResult } from '@takt/sim-engine';
import {
  isSimulationResponse,
  type SimulationRequest,
} from './simulation-messages.js';

/** The part of a web worker the simulation client uses. */
export interface SimulationWorker {
  postMessage(request: SimulationRequest): void;
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

/** Runs scenarios away from the page. */
export interface SimulationClient {
  run(plant: Plant, scenarioId: string): Promise<RunResult>;
}

/**
 * Creates a client that runs scenarios in a worker, created on the first run
 * and created again after it fails. It runs one scenario at a time: a run
 * started before the previous one settles leaves the previous one pending.
 *
 * @param createWorker - Creates the worker.
 * @returns The client; a run rejects on any failure, with no detail.
 */
export function createSimulationClient(
  createWorker: () => SimulationWorker,
): SimulationClient {
  let worker: SimulationWorker | null = null;

  return {
    run: (plant, scenarioId) =>
      new Promise((resolve, reject) => {
        const current = worker ?? createWorker();

        worker = current;

        current.onmessage = (event) => {
          if (
            isSimulationResponse(event.data) &&
            event.data.type === 'result'
          ) {
            resolve(event.data.result);

            return;
          }

          reject(unexpectedFailure());
        };

        current.onerror = () => {
          worker = null;
          reject(unexpectedFailure());
        };

        current.postMessage({ type: 'run', plant, scenarioId });
      }),
  };
}

function unexpectedFailure(): Error {
  return new Error('Unexpected simulation failure');
}
