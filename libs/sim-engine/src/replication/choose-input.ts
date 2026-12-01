import { itemAt } from '../collections/item-at.js';

/**
 * Chooses where an element pulls its next part from: among its inputs whose
 * available part goes to it, the one whose part has waited longest; on a
 * tie, a part that was reworked comes first, then the first in connection
 * order (RN-SIM-014, RN-SIM-018).
 *
 * @param inputIndices - The input elements, in connection order.
 * @param availableSinceSec - For every element, since when its next part is
 *   available, in seconds; `Infinity` when it has none.
 * @param headReworked - Whether the available part of an input was sent to
 *   rework before (RN-SIM-006).
 * @param acceptsFrom - Whether the available part of an input goes to the
 *   pulling element. Both predicates are asked only for inputs with an
 *   available part, so they may read it.
 * @returns The index of the chosen element, or −1 when no input has a part
 *   for it.
 *
 * @example
 * const from = chooseInput(station.inputIndices, availableSinceSec, headReworked, acceptsFrom);
 */
export function chooseInput(
  inputIndices: readonly number[],
  availableSinceSec: readonly number[],
  headReworked: (fromIndex: number) => boolean,
  acceptsFrom: (fromIndex: number) => boolean,
): number {
  let chosen = -1;
  let oldestSec = Infinity;
  let chosenReworked = false;

  for (const index of inputIndices) {
    const sinceSec = itemAt(availableSinceSec, index);

    if (sinceSec > oldestSec || sinceSec === Infinity || !acceptsFrom(index)) {
      continue;
    }

    const reworked = headReworked(index);

    if (sinceSec < oldestSec || (reworked && !chosenReworked)) {
      chosen = index;
      oldestSec = sinceSec;
      chosenReworked = reworked;
    }
  }

  return chosen;
}
