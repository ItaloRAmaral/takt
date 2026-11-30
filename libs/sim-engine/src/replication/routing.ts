import { itemAt } from '../collections/item-at.js';
import type {
  CompiledElement,
  CompiledRouting,
} from '../model/compiled-plant.js';
import { nextUniform } from '../rng/mrg32k3a.js';
import type { Run } from './run-state.js';
import { streamOf } from './stream-of.js';

/**
 * The destination a part holds while its element routes by shortest queue:
 * it chooses only when it can move (RN-SIM-019).
 */
export const SHORTEST_QUEUE = -1;

/**
 * The destination a part holds until it is ready to leave its element and
 * decides one.
 */
export const UNDECIDED = -2;

/** An element whose parts leave through a routing rule. */
export type RoutedElement = Extract<CompiledElement, { routing: unknown }>;

/**
 * Picks the share a uniform falls in: the first position whose running sum
 * of percentages is above 100 times the uniform.
 *
 * @param cumulativePct - The running sums of the shares, ending at 100.
 * @param uniform - A uniform in (0, 1).
 * @returns The position of the share; −1 only for a uniform of 1 or more.
 *
 * @example
 * pickShare([70, 100], 0.75); // 1
 */
export function pickShare(
  cumulativePct: readonly number[],
  uniform: number,
): number {
  return cumulativePct.findIndex((sumPct) => 100 * uniform < sumPct);
}

/**
 * Chooses the destination with room that holds fewest parts; ties go to the
 * first in the order of the destinations (RN-SIM-019).
 *
 * @param toIndices - The destinations, in connection order.
 * @param partsByElement - The parts each element holds.
 * @param hasRoom - Whether an element has room now.
 * @returns The chosen element, or −1 when no destination has room.
 *
 * @example
 * const to = chooseShortestQueue(routing.toIndices, run.partsByElement, run.hasRoomAt);
 */
export function chooseShortestQueue(
  toIndices: readonly number[],
  partsByElement: readonly (readonly number[])[],
  hasRoom: (index: number) => boolean,
): number {
  let chosen = -1;
  let fewestCount = Infinity;

  for (const index of toIndices) {
    const heldCount = itemAt(partsByElement, index).length;

    if (heldCount < fewestCount && hasRoom(index)) {
      chosen = index;
      fewestCount = heldCount;
    }
  }

  return chosen;
}

/**
 * Decides where a part that is ready to leave an element goes: the only
 * output; by quality, the good exit, or for a defective part the rework exit
 * while it has reworks left and then the scrap (RN-SIM-006); the
 * destination it draws by percentage; or {@link SHORTEST_QUEUE}
 * (RN-SIM-019). Sending a part to rework counts the rework.
 *
 * @param run - The replication; the part's destination changes, a
 *   percentage rule draws from the element's routing stream, and a rework
 *   counts.
 * @param element - The element the part leaves.
 * @param partId - The part.
 * @param defective - Whether the part came out of a station defective.
 * @throws {Error} Without a code, a defect: a percentage rule without its
 *   routing stream.
 *
 * @example
 * decideDestination(run, buffer, partId, false);
 */
export function decideDestination(
  run: Run,
  element: RoutedElement,
  partId: number,
  defective: boolean,
): void {
  run.destinationByPart[partId - 1] = destinationOf(
    run,
    element,
    partId,
    defective,
  );
}

function destinationOf(
  run: Run,
  element: RoutedElement,
  partId: number,
  defective: boolean,
): number {
  const { routing } = element;

  switch (routing.rule) {
    case 'single':
      return routing.toIndex;

    case 'byQuality':
      return qualityDestination(run, routing, partId, defective);

    case 'byPercentage':
      return itemAt(
        routing.toIndices,
        pickShare(
          routing.cumulativePct,
          nextUniform(streamOf(run.routingStreams, element)),
        ),
      );

    case 'shortestQueue':
      return SHORTEST_QUEUE;
  }
}

function qualityDestination(
  run: Run,
  routing: Extract<CompiledRouting, { rule: 'byQuality' }>,
  partId: number,
  defective: boolean,
): number {
  if (!defective) {
    return routing.goodIndex;
  }

  const reworkCount = itemAt(run.reworkCountByPart, partId - 1);

  if (routing.reworkIndex === -1 || reworkCount >= run.plant.reworkLimit) {
    return routing.scrapIndex;
  }

  run.reworkCountByPart[partId - 1] = reworkCount + 1;
  run.counts.reworkCount += 1;

  return routing.reworkIndex;
}
