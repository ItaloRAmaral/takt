import type { Plant } from '@takt/plant-schema';
import type { RunResult } from '@takt/sim-engine';

/** Asks the worker to run one scenario of a plant. */
export interface RunRequest {
  readonly type: 'run';
  readonly plant: Plant;
  readonly scenarioId: string;
}

/** What the page sends to the simulation worker. */
export type SimulationRequest = RunRequest;

/** What the simulation worker sends back to the page. */
export type SimulationResponse =
  | { readonly type: 'result'; readonly result: RunResult }
  | { readonly type: 'unexpectedError' };

/**
 * Tells whether a message the worker received is a simulation request,
 * checking its type and its top-level fields only.
 *
 * @param data - The message data.
 * @returns Whether it is a simulation request.
 */
export function isSimulationRequest(data: unknown): data is SimulationRequest {
  return (
    isRecord(data) &&
    data['type'] === 'run' &&
    isRecord(data['plant']) &&
    typeof data['scenarioId'] === 'string'
  );
}

/**
 * Tells whether a message the page received is a simulation response,
 * checking its type and its top-level fields only.
 *
 * @param data - The message data.
 * @returns Whether it is a simulation response.
 */
export function isSimulationResponse(
  data: unknown,
): data is SimulationResponse {
  if (!isRecord(data)) {
    return false;
  }

  return (
    (data['type'] === 'result' && isRecord(data['result'])) ||
    data['type'] === 'unexpectedError'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
