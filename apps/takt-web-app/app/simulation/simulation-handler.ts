import { run } from '@takt/sim-engine';
import {
  isSimulationRequest,
  type SimulationResponse,
} from './simulation-messages.js';

/**
 * Answers one message the simulation worker received: runs the requested
 * scenario, or answers `unexpectedError` when the message is not a request or
 * the run throws.
 *
 * @param data - The message data.
 * @param post - Sends the response back to the page.
 */
export function handleSimulationMessage(
  data: unknown,
  post: (response: SimulationResponse) => void,
): void {
  if (!isSimulationRequest(data)) {
    post({ type: 'unexpectedError' });

    return;
  }

  try {
    const result = run(data.plant, data.scenarioId, { recordLog: false });

    post({ type: 'result', result });
  } catch {
    post({ type: 'unexpectedError' });
  }
}
