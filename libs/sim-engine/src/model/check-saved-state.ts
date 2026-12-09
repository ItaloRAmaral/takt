import type { Plant, Scenario } from '@takt/plant-schema';
import { itemAt } from '../collections/item-at.js';
import type { RunIssue } from '../errors/simulation-error.js';
import type {
  SavedElement,
  SavedState,
  SavedStructure,
} from '../replication/saved-state.js';
import { ENGINE_VERSION } from '../version.js';
import type { CompiledElement } from './compiled-plant.js';
import { describeStructure } from './describe-structure.js';
import { paramPathOf } from './param-path.js';

const CONVEYOR_PARAMS: readonly string[] = [
  'lengthM',
  'speedMPerMin',
  'capacity',
];

/** What the check of a saved state reads. */
export interface SavedStateCheck {
  /** The plant, before the scenario's overrides. */
  readonly plant: Plant;
  /** The continue scenario. */
  readonly scenario: Scenario;
  /** Its position in the plant. */
  readonly scenarioIndex: number;
  /** The elements with the scenario applied, in document order. */
  readonly elements: readonly CompiledElement[];
  /** The state from the run options. */
  readonly savedState: SavedState;
}

/**
 * Every reason a saved state cannot continue a scenario (RN-SIM-007). With
 * another engine version or another plant structure, that is the only
 * reason, since the rest of the state cannot be read safely. Otherwise
 * every other reason at once: the seed, the replications, then per element
 * in document order the capacities below the saved parts, the conveyors
 * holding parts whose belt changed and the stations under repair whose
 * failure the scenario removes, over the replications that continue.
 *
 * @param input - The plant, the scenario, the compiled elements and the
 *   saved state.
 * @returns The issues, empty when the state can continue.
 *
 * @example
 * const issues = findSavedStateIssues({ plant, scenario, scenarioIndex, elements, savedState });
 */
export function findSavedStateIssues(input: SavedStateCheck): RunIssue[] {
  const { plant, scenario, scenarioIndex, savedState } = input;

  if (savedState.engineVersion !== ENGINE_VERSION) {
    return [{ path: [], code: 'SAVED_STATE_ENGINE_CHANGED' }];
  }

  if (!isSameStructure(describeStructure(plant), savedState.structure)) {
    return [{ path: [], code: 'SAVED_STATE_PLANT_CHANGED' }];
  }

  const issues: RunIssue[] = [];

  if (scenario.seed !== savedState.seed) {
    issues.push({
      path: ['scenarios', scenarioIndex, 'seed'],
      code: 'SAVED_STATE_SEED_CHANGED',
    });
  }

  if (scenario.replicationCount > savedState.replications.length) {
    issues.push({
      path: ['scenarios', scenarioIndex, 'replicationCount'],
      code: 'SAVED_STATE_TOO_FEW_REPLICATIONS',
    });
  }

  const continuing = savedState.replications.slice(
    0,
    scenario.replicationCount,
  );

  for (const element of input.elements) {
    const saved = continuing.map(({ elements }) =>
      itemAt(elements, element.index),
    );
    const issue = findElementIssue(input, element, saved);

    if (issue !== null) {
      issues.push(issue);
    }
  }

  return issues;
}

function isSameStructure(
  current: SavedStructure,
  saved: SavedStructure,
): boolean {
  return (
    current.elements.length === saved.elements.length &&
    current.connections.length === saved.connections.length &&
    current.elements.every(
      ({ id, type }, index) =>
        id === itemAt(saved.elements, index).id &&
        type === itemAt(saved.elements, index).type,
    ) &&
    current.connections.every(
      ({ from, to }, index) =>
        from === itemAt(saved.connections, index).from &&
        to === itemAt(saved.connections, index).to,
    )
  );
}

function findElementIssue(
  input: SavedStateCheck,
  element: CompiledElement,
  saved: readonly SavedElement[],
): RunIssue | null {
  switch (element.kind) {
    case 'source':
      return capacityIssue(
        input,
        element,
        'queueCapacity',
        element.queueCapacity,
        saved,
      );

    case 'buffer':
      return capacityIssue(input, element, 'capacity', element.capacity, saved);

    case 'conveyor':
      return conveyorIssue(input, element, saved);

    case 'station':
      return element.failure === null && saved.some(({ down }) => down)
        ? {
            elementId: element.id,
            path: paramPathOf(
              input.scenario,
              input.scenarioIndex,
              element,
              'failure',
            ),
            code: 'SAVED_STATE_REPAIR_REMOVED',
          }
        : null;

    case 'sink':
    case 'scrap':
      return null;
  }
}

function capacityIssue(
  input: SavedStateCheck,
  element: CompiledElement,
  param: string,
  capacity: number,
  saved: readonly SavedElement[],
): RunIssue | null {
  return saved.some(({ partIds }) => partIds.length > capacity)
    ? {
        elementId: element.id,
        path: paramPathOf(input.scenario, input.scenarioIndex, element, param),
        code: 'SAVED_STATE_OVER_CAPACITY',
      }
    : null;
}

function conveyorIssue(
  input: SavedStateCheck,
  conveyor: Extract<CompiledElement, { kind: 'conveyor' }>,
  saved: readonly SavedElement[],
): RunIssue | null {
  const changed = saved.some(
    ({ partIds, transitSec, spacingSec }) =>
      partIds.length > 0 &&
      (transitSec !== conveyor.transitSec ||
        spacingSec !== conveyor.spacingSec),
  );

  if (!changed) {
    return null;
  }

  const overrideIndex = input.scenario.overrides.findIndex(
    (override) =>
      'elementId' in override &&
      override.elementId === conveyor.id &&
      CONVEYOR_PARAMS.includes(override.param),
  );

  return {
    elementId: conveyor.id,
    path:
      overrideIndex === -1
        ? ['elements', conveyor.index, 'params']
        : [
            'scenarios',
            input.scenarioIndex,
            'overrides',
            overrideIndex,
            'value',
          ],
    code: 'SAVED_STATE_CONVEYOR_CHANGED',
  };
}
