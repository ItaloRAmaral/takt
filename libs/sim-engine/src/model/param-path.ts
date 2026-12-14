import type { Scenario } from '@takt/plant-schema';

/**
 * Where a problem with an element parameter points: the scenario's override
 * of that parameter when there is one, otherwise the parameter in the plant.
 *
 * @param scenario - The scenario that runs.
 * @param scenarioIndex - Its position in the plant.
 * @param element - The element's id and its position in the plant.
 * @param param - The parameter.
 * @returns The path, to which the keys inside the parameter's value may be
 *   added.
 *
 * @example
 * paramPathOf(scenario, 0, { id: 'b1', index: 2 }, 'capacity'); // ['elements', 2, 'params', 'capacity']
 */
export function paramPathOf(
  scenario: Scenario,
  scenarioIndex: number,
  element: { readonly id: string; readonly index: number },
  param: string,
): (string | number)[] {
  const overrideIndex = scenario.overrides.findIndex(
    (override) =>
      'elementId' in override &&
      override.elementId === element.id &&
      override.param === param,
  );

  return overrideIndex === -1
    ? ['elements', element.index, 'params', param]
    : ['scenarios', scenarioIndex, 'overrides', overrideIndex, 'value'];
}
