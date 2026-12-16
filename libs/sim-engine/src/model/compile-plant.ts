import type {
  Plant,
  PlantElement,
  Scenario,
  TimeDistribution,
} from '@takt/plant-schema';
import { applyScenario } from '@takt/plant-schema/apply-scenario';
import { itemAt } from '../collections/item-at.js';
import { truncationMass } from '../distributions/truncated-normal.js';
import { SimulationError, type RunIssue } from '../errors/simulation-error.js';
import type { ResolvedRunOptions } from '../replication/run-options.js';
import type { SavedState } from '../replication/saved-state.js';
import { findStreamStart, type StreamStart } from '../rng/mrg32k3a.js';
import { assignStreamIndices, streamIndexOf } from '../rng/stream-index.js';
import type {
  CompiledElement,
  CompiledFailure,
  CompiledPlant,
  CompiledRouting,
} from './compiled-plant.js';
import {
  findSavedStateIssues,
  type SavedStateCheck,
} from './check-saved-state.js';
import { paramPathOf } from './param-path.js';
import { streamKeyOf } from './stream-key.js';
import { toVariability } from './to-variability.js';

/**
 * Prepares a validated plant to run one scenario: applies the scenario's
 * overrides field by field (`applyScenario`), converts the times to
 * the engine's variabilities and the conveyors to seconds of belt
 * movement, builds the element graph with inputs in connection order and
 * routing rules as element indices, and assigns each random purpose of each
 * element its stream from the scenario's seed (`<id>:interarrival`,
 * `<id>:cycle`, `<id>:defect` for every station, `<id>:failure` and
 * `<id>:repair` for a station that fails, `<id>:routing` for a percentage
 * rule).
 *
 * @param plant - A plant accepted by `validatePlant`.
 * @param scenarioId - One of the plant's scenarios.
 * @param options - The run options: the limits and, in the continue mode,
 *   the saved state.
 * @returns The plant as one replication of the scenario runs it; in the
 *   continue mode, from the end of the saved run, with the saved state.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` when the plant has
 *   more elements, or the scenario a longer duration, than the limits;
 *   `INVALID_PLANT` with `MISSING_WARMUP` for a steady state without a
 *   warm-up, with `INVALID_WARMUP` for a warm-up that reaches the duration in
 *   whole seconds (RN-SIM-007), with every `EMPTY_TRUNCATION`, with a
 *   `STREAM_COLLISION`, or, in the continue mode, with the reasons the saved
 *   state cannot continue (`findSavedStateIssues`).
 * @throws {Error} Without a code, a defect of the caller: an unknown
 *   scenario, or an element without a routing rule whose number of outputs
 *   is not one.
 *
 * @example
 * const compiled = compilePlant(plant, 'base', { limits, recordLog: false });
 */
export function compilePlant(
  plant: Plant,
  scenarioId: string,
  options: ResolvedRunOptions,
): CompiledPlant {
  const { limits } = options;

  if (plant.elements.length > limits.elementCount) {
    throw new SimulationError(
      'SIMULATION_LIMIT_EXCEEDED',
      { limit: 'elementCount', replication: null },
      `The plant has ${String(plant.elements.length)} elements, above the limit of ${String(limits.elementCount)}.`,
    );
  }

  const scenarioIndex = plant.scenarios.findIndex(
    ({ id }) => id === scenarioId,
  );

  if (scenarioIndex === -1) {
    throw new Error(`The plant has no scenario "${scenarioId}".`);
  }

  const scenario = itemAt(plant.scenarios, scenarioIndex);

  if (scenario.mode === 'steadyState' && scenario.warmupMin === null) {
    throwWarmupIssue(scenarioIndex, 'MISSING_WARMUP');
  }

  const applied = applyScenario(plant, scenarioId);
  // Whole seconds: the product of hours and 3600 is not always exact (1.1 h
  // gives 3960.0000000000005 s), and an event at the end must not run.
  const durationSec = Math.round(scenario.durationH * 3600);

  if (durationSec > limits.durationSec) {
    throw new SimulationError(
      'SIMULATION_LIMIT_EXCEEDED',
      { limit: 'durationSec', replication: null },
      `The scenario runs ${String(durationSec)} s, above the limit of ${String(limits.durationSec)} s.`,
    );
  }

  // The schema compares minutes with hours before any rounding, so a warm-up
  // just below the duration can still round up to it and leave no window.
  const warmupSec = Math.round((scenario.warmupMin ?? 0) * 60);

  if (warmupSec >= durationSec) {
    throwWarmupIssue(scenarioIndex, 'INVALID_WARMUP');
  }

  const issues = findEmptyTruncations(applied, scenario, scenarioIndex);

  if (issues.length > 0) {
    throw new SimulationError(
      'INVALID_PLANT',
      { issues },
      'A truncated normal of the plant holds no probability.',
    );
  }

  const streamIndices = assignStreamIndices(
    scenario.seed,
    applied.elements.flatMap(streamKeysOf),
  );

  const indexById = new Map(
    applied.elements.map((element, index) => [element.id, index]),
  );
  const graph = { plant: applied, indexById, streamIndices };
  const elements = applied.elements.map((element, index) =>
    compileElement(element, index, graph),
  );
  const savedState =
    scenario.mode === 'continue'
      ? checkSavedState(
          { plant, scenario, scenarioIndex, elements },
          options.savedState,
        )
      : null;
  const startSec = savedState?.endSec ?? 0;

  return {
    startSec,
    endSec: startSec + durationSec,
    durationSec,
    warmupSec,
    elements,
    reworkLimit: applied.settings.reworkLimit,
    savedState,
  };
}

function checkSavedState(
  input: Omit<SavedStateCheck, 'savedState'>,
  savedState: SavedState | undefined,
): SavedState {
  if (savedState === undefined) {
    throwSavedStateIssues(input.scenarioIndex, [
      {
        path: ['scenarios', input.scenarioIndex, 'mode'],
        code: 'MISSING_SAVED_STATE',
      },
    ]);
  }

  const issues = findSavedStateIssues({ ...input, savedState });

  if (issues.length > 0) {
    throwSavedStateIssues(input.scenarioIndex, issues);
  }

  return savedState;
}

function throwSavedStateIssues(
  scenarioIndex: number,
  issues: readonly RunIssue[],
): never {
  throw new SimulationError(
    'INVALID_PLANT',
    { issues },
    `The saved state cannot continue scenario ${String(scenarioIndex)}.`,
  );
}

function throwWarmupIssue(
  scenarioIndex: number,
  code: 'MISSING_WARMUP' | 'INVALID_WARMUP',
): never {
  throw new SimulationError(
    'INVALID_PLANT',
    { issues: [{ path: ['scenarios', scenarioIndex, 'warmupMin'], code }] },
    `The warm-up of scenario ${String(scenarioIndex)} cannot run: ${code}.`,
  );
}

type StationFailure = Extract<
  PlantElement,
  { type: 'production.station' }
>['params']['failure'];

type RoutedElement = Extract<PlantElement, { routing: unknown }>;

interface Graph {
  readonly plant: Plant;
  readonly indexById: ReadonlyMap<string, number>;
  readonly streamIndices: ReadonlyMap<string, bigint>;
}

function compileElement(
  element: PlantElement,
  index: number,
  graph: Graph,
): CompiledElement {
  const base = { id: element.id, index };

  switch (element.type) {
    case 'production.source':
      return {
        kind: 'source',
        ...base,
        interarrival: toVariability(element.params.interarrival),
        queueCapacity: element.params.queueCapacity,
        streamStart: streamStartOf(
          graph,
          streamKeyOf(element.id, 'interarrival'),
        ),
        routing: compileRouting(element, graph),
      };

    case 'production.station':
      return {
        kind: 'station',
        ...base,
        cycle: toVariability(element.params.cycle),
        streamStart: streamStartOf(graph, streamKeyOf(element.id, 'cycle')),
        idealCycleSec: element.params.idealCycleSec,
        defectRate: element.params.defectRate,
        defectStreamStart: streamStartOf(
          graph,
          streamKeyOf(element.id, 'defect'),
        ),
        failure: compileFailure(element.id, element.params.failure, graph),
        inputIndices: inputsOf(element, graph),
        routing: compileRouting(element, graph),
      };

    case 'production.buffer':
      return {
        kind: 'buffer',
        ...base,
        capacity: element.params.capacity,
        inputIndices: inputsOf(element, graph),
        routing: compileRouting(element, graph),
      };

    case 'production.conveyor': {
      const { lengthM, speedMPerMin, capacity } = element.params;
      // One rounding when lengthM × 60 is exact, two with (lengthM / speed) × 60.
      const transitSec = (lengthM * 60) / speedMPerMin;

      return {
        kind: 'conveyor',
        ...base,
        transitSec,
        spacingSec: transitSec / capacity,
        capacity,
        inputIndices: inputsOf(element, graph),
        routing: compileRouting(element, graph),
      };
    }

    case 'production.sink':
      return { kind: 'sink', ...base, inputIndices: inputsOf(element, graph) };

    case 'production.scrap':
      return { kind: 'scrap', ...base, inputIndices: inputsOf(element, graph) };
  }
}

function compileFailure(
  id: string,
  failure: StationFailure,
  graph: Graph,
): CompiledFailure | null {
  if (failure === null) {
    return null;
  }

  return {
    timeToFailure: toVariability(failure.timeToFailure),
    repairTime: toVariability(failure.repairTime),
    failureStreamStart: streamStartOf(graph, streamKeyOf(id, 'failure')),
    repairStreamStart: streamStartOf(graph, streamKeyOf(id, 'repair')),
  };
}

function compileRouting(element: RoutedElement, graph: Graph): CompiledRouting {
  const { routing } = element;
  const outputs = outputsOf(element, graph);

  if (routing === null) {
    if (outputs.length !== 1) {
      throw new Error(
        `The element ${element.id} has ${String(outputs.length)} outputs and no routing rule.`,
      );
    }

    return { rule: 'single', toIndex: itemAt(outputs, 0) };
  }

  switch (routing.rule) {
    case 'byQuality':
      return {
        rule: 'byQuality',
        goodIndex: indexOf(graph.indexById, routing.good),
        reworkIndex:
          routing.rework === null
            ? -1
            : indexOf(graph.indexById, routing.rework),
        scrapIndex: indexOf(graph.indexById, routing.scrap),
      };

    case 'byPercentage':
      return {
        rule: 'byPercentage',
        toIndices: routing.shares.map(({ to }) => indexOf(graph.indexById, to)),
        cumulativePct: runningSums(
          routing.shares.map(({ sharePct }) => sharePct),
        ),
        streamStart: streamStartOf(graph, streamKeyOf(element.id, 'routing')),
      };

    case 'shortestQueue':
      return { rule: 'shortestQueue', toIndices: outputs };
  }
}

function runningSums(values: readonly number[]): number[] {
  const sums: number[] = [];
  let sum = 0;

  for (const value of values) {
    sum += value;
    sums.push(sum);
  }

  return sums;
}

function streamStartOf(graph: Graph, key: string): StreamStart {
  return findStreamStart(streamIndexOf(graph.streamIndices, key));
}

function inputsOf(element: PlantElement, graph: Graph): number[] {
  return graph.plant.connections
    .filter(({ to }) => to === element.id)
    .map(({ from }) => indexOf(graph.indexById, from));
}

function outputsOf(element: PlantElement, graph: Graph): number[] {
  return graph.plant.connections
    .filter(({ from }) => from === element.id)
    .map(({ to }) => indexOf(graph.indexById, to));
}

function indexOf(indexById: ReadonlyMap<string, number>, id: string): number {
  const index = indexById.get(id);

  if (index === undefined) {
    throw new Error(`A connection names the unknown element ${id}.`);
  }

  return index;
}

function findEmptyTruncations(
  applied: Plant,
  scenario: Scenario,
  scenarioIndex: number,
): RunIssue[] {
  const issues: RunIssue[] = [];

  applied.elements.forEach((element, index) => {
    for (const { param, field, distribution } of timesOf(element)) {
      if (isEmptyTruncation(distribution)) {
        issues.push({
          elementId: element.id,
          path: [
            ...paramPathOf(
              scenario,
              scenarioIndex,
              { id: element.id, index },
              param,
            ),
            ...field,
          ],
          code: 'EMPTY_TRUNCATION',
        });
      }
    }
  });

  return issues;
}

function isEmptyTruncation(distribution: TimeDistribution): boolean {
  return (
    distribution.dist === 'truncatedNormal' &&
    truncationMass(
      distribution.meanSec,
      distribution.standardDeviationSec,
      distribution.minSec,
      distribution.maxSec ?? Infinity,
    ) === 0
  );
}

interface TimeField {
  /** The element parameter that holds the time. */
  readonly param: string;
  /** The keys from the parameter's value to the time. */
  readonly field: readonly string[];
  /** The time, as the plant document stores it. */
  readonly distribution: TimeDistribution;
}

function timesOf(element: PlantElement): TimeField[] {
  switch (element.type) {
    case 'production.source':
      return [
        {
          param: 'interarrival',
          field: [],
          distribution: element.params.interarrival,
        },
      ];

    case 'production.station': {
      const { cycle, failure } = element.params;
      const times: TimeField[] = [
        { param: 'cycle', field: [], distribution: cycle },
      ];

      if (failure !== null) {
        times.push(
          {
            param: 'failure',
            field: ['timeToFailure'],
            distribution: failure.timeToFailure,
          },
          {
            param: 'failure',
            field: ['repairTime'],
            distribution: failure.repairTime,
          },
        );
      }

      return times;
    }

    case 'production.buffer':
    case 'production.conveyor':
    case 'production.sink':
    case 'production.scrap':
      return [];
  }
}

function streamKeysOf(element: PlantElement): string[] {
  const routingKeys =
    'routing' in element && element.routing?.rule === 'byPercentage'
      ? [streamKeyOf(element.id, 'routing')]
      : [];

  switch (element.type) {
    case 'production.source':
      return [streamKeyOf(element.id, 'interarrival'), ...routingKeys];

    case 'production.station':
      return [
        streamKeyOf(element.id, 'cycle'),
        streamKeyOf(element.id, 'defect'),
        ...(element.params.failure === null
          ? []
          : [
              streamKeyOf(element.id, 'failure'),
              streamKeyOf(element.id, 'repair'),
            ]),
        ...routingKeys,
      ];

    case 'production.buffer':
    case 'production.conveyor':
      return routingKeys;

    case 'production.sink':
    case 'production.scrap':
      return [];
  }
}
