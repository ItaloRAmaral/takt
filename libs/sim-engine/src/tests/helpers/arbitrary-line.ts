import type {
  BufferElement,
  Connection,
  Plant,
  PlantElement,
  StationElement,
  TimeDistribution,
} from '@takt/plant-schema';
import fc from 'fast-check';
import { itemAt } from '../../collections/item-at.js';
import {
  makeBuffer,
  makeConveyor,
  makeGraphPlant,
  makePlant,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
} from './make-plant.js';

/** The sink of every generated line. */
export const ARBITRARY_LINE_SINK_ID = 'snk1';

/** The sink and the scrap of every generated plant. */
export const ARBITRARY_PLANT_EXIT_IDS: readonly string[] = ['snk1', 'scr1'];

const timeDistribution: fc.Arbitrary<TimeDistribution> = fc.oneof(
  fc.record({
    dist: fc.constant<'fixed'>('fixed'),
    valueSec: fc.integer({ min: 1, max: 120 }),
  }),
  fc.record({
    dist: fc.constant<'exponential'>('exponential'),
    meanSec: fc.integer({ min: 1, max: 120 }),
  }),
  fc
    .tuple(
      fc.integer({ min: 0, max: 60 }),
      fc.integer({ min: 0, max: 60 }),
      fc.integer({ min: 1, max: 60 }),
    )
    .map(([minSec, toModeSec, toMaxSec]): TimeDistribution => ({
      dist: 'triangular',
      minSec,
      modeSec: minSec + toModeSec,
      maxSec: minSec + toModeSec + toMaxSec,
    })),
);

const sourceParams = fc.record({
  interarrival: timeDistribution,
  queueCapacity: fc.integer({ min: 0, max: 5 }),
});

const stage = fc.oneof(
  fc.record({
    kind: fc.constant<'station'>('station'),
    cycle: timeDistribution,
  }),
  fc.record({
    kind: fc.constant<'buffer'>('buffer'),
    capacity: fc.integer({ min: 1, max: 5 }),
  }),
);

/**
 * Generates lines the engine runs from sub-plan 4 on: one or two sources
 * that join at a station, then one to four stations or buffers, then a sink.
 * Times are fixed, exponential or triangular, source queues hold 0 to 5
 * parts, buffers 1 to 5, and the shift lasts 1 h. Every generated plant is
 * accepted by `validatePlant`.
 *
 * @returns The plant generator.
 *
 * @example
 * fc.assert(fc.property(arbitraryLine(), (plant) => { ... }), { seed: 42 });
 */
export function arbitraryLine(): fc.Arbitrary<Plant> {
  return fc
    .record({
      sources: fc.array(sourceParams, { minLength: 1, maxLength: 2 }),
      joinCycle: timeDistribution,
      stages: fc.array(stage, { minLength: 1, maxLength: 4 }),
    })
    .map(({ sources, joinCycle, stages }) => {
      const sourceElements = sources.map((params, i) =>
        makeSource({ id: `src${String(i + 1)}`, pos: [0, 2 * i], params }),
      );

      const join = makeStation({
        pos: [2, 0],
        params: { ...makeStation().params, cycle: joinCycle },
      });

      const stageElements = stages.map((params, i): PlantElement => {
        const id = `s${String(i + 1)}`;
        const pos: [number, number] = [4 + 2 * i, 0];

        return params.kind === 'station'
          ? makeStation({
              id,
              pos,
              params: { ...makeStation().params, cycle: params.cycle },
            })
          : makeBuffer({ id, pos, params: { capacity: params.capacity } });
      });

      const sink = makeSink({
        id: ARBITRARY_LINE_SINK_ID,
        pos: [4 + 2 * stages.length, 0],
      });

      const links = sourceElements.map((source): [string, string] => [
        source.id,
        join.id,
      ]);

      let previous: PlantElement = join;

      for (const element of [...stageElements, sink]) {
        links.push([previous.id, element.id]);
        previous = element;
      }

      const connections = links.map(([from, to], i): Connection => ({
        id: `c${String(i + 1)}`,
        from,
        to,
        kind: 'direct',
      }));

      return makePlant({
        elements: [...sourceElements, join, ...stageElements, sink],
        connections,
        scenarios: [makeScenario({ durationSec: 3600 })],
      });
    });
}

type Failure = StationElement['params']['failure'];

type PlantStage =
  | {
      readonly kind: 'station';
      readonly cycle: TimeDistribution;
      readonly failure: Failure;
    }
  | { readonly kind: 'buffer'; readonly capacity: number }
  | {
      readonly kind: 'conveyor';
      readonly lengthM: number;
      readonly speedMPerMin: number;
      readonly capacity: number;
    };

type Split =
  | { readonly rule: 'byPercentage'; readonly toFirstPct: number }
  | { readonly rule: 'shortestQueue' };

const failureTime: fc.Arbitrary<TimeDistribution> = fc.oneof(
  fc.record({
    dist: fc.constant<'fixed'>('fixed'),
    valueSec: fc.integer({ min: 1, max: 600 }),
  }),
  fc.record({
    dist: fc.constant<'exponential'>('exponential'),
    meanSec: fc.integer({ min: 1, max: 600 }),
  }),
);

const failure: fc.Arbitrary<Failure> = fc.option(
  fc.record({ timeToFailure: failureTime, repairTime: failureTime }),
);

const plantStage: fc.Arbitrary<PlantStage> = fc.oneof(
  fc.record({
    kind: fc.constant<'station'>('station'),
    cycle: timeDistribution,
    failure,
  }),
  fc.record({
    kind: fc.constant<'buffer'>('buffer'),
    capacity: fc.integer({ min: 1, max: 5 }),
  }),
  fc.record({
    kind: fc.constant<'conveyor'>('conveyor'),
    lengthM: fc.integer({ min: 1, max: 20 }),
    speedMPerMin: fc.integer({ min: 1, max: 60 }),
    capacity: fc.integer({ min: 1, max: 5 }),
  }),
);

const split: fc.Arbitrary<Split> = fc.oneof(
  fc.record({
    rule: fc.constant<'byPercentage'>('byPercentage'),
    toFirstPct: fc.integer({ min: 1, max: 99 }),
  }),
  fc.record({ rule: fc.constant<'shortestQueue'>('shortestQueue') }),
);

function makeTimedStation(
  id: string,
  cycle: TimeDistribution,
  stationFailure: Failure = null,
): StationElement {
  return makeStation({
    id,
    params: { ...makeStation().params, cycle, failure: stationFailure },
  });
}

function makeStage(id: string, stage: PlantStage): PlantElement {
  switch (stage.kind) {
    case 'station':
      return makeTimedStation(id, stage.cycle, stage.failure);

    case 'buffer':
      return makeBuffer({ id, params: { capacity: stage.capacity } });

    case 'conveyor':
      return makeConveyor({
        id,
        params: {
          lengthM: stage.lengthM,
          speedMPerMin: stage.speedMPerMin,
          capacity: stage.capacity,
        },
      });
  }
}

function makeSplitter(capacity: number, rule: Split): BufferElement {
  return makeBuffer({
    id: 'd1',
    params: { capacity },
    routing:
      rule.rule === 'byPercentage'
        ? {
            rule: 'byPercentage',
            shares: [
              { to: 'pa', sharePct: rule.toFirstPct },
              { to: 'pb', sharePct: 100 - rule.toFirstPct },
            ],
          }
        : { rule: 'shortestQueue' },
  });
}

function makeQualityCheck(
  cycle: TimeDistribution,
  defectRate: number,
  hasRework: boolean,
): StationElement {
  return makeStation({
    id: 'q1',
    params: { ...makeStation().params, cycle, defectRate },
    routing: {
      rule: 'byQuality',
      good: 'snk1',
      rework: hasRework ? 'rw1' : null,
      scrap: 'scr1',
    },
  });
}

/**
 * Generates plants with every feature the engine runs from sub-plan 5 on,
 * flowing only forward so they never deadlock: one or two sources join at a
 * station `m1`; one to three stations (with or without failures), buffers or
 * conveyors follow; a buffer `d1` splits the parts by percentage or shortest
 * queue between stations `pa` and `pb`, which join at a quality station `q1`
 * with defects; `q1` sends good parts to the sink, defective ones to the
 * scrap and, when it has a rework exit, to a rework station `rw1` that feeds
 * the sink. Failure times are fixed or exponential, from 1 to 600 s; the
 * rework limit is 0 to 3 and the shift lasts 1 h. Every generated plant is
 * accepted by `validatePlant`.
 *
 * @returns The plant generator.
 *
 * @example
 * fc.assert(fc.property(arbitraryPlant(), (plant) => { ... }), { seed: 42 });
 */
export function arbitraryPlant(): fc.Arbitrary<Plant> {
  return fc
    .record({
      sources: fc.array(sourceParams, { minLength: 1, maxLength: 2 }),
      joinCycle: timeDistribution,
      joinFailure: failure,
      stages: fc.array(plantStage, { minLength: 1, maxLength: 3 }),
      splitCapacity: fc.integer({ min: 1, max: 5 }),
      split,
      parallelCycles: fc.tuple(timeDistribution, timeDistribution),
      qualityCycle: timeDistribution,
      defectRate: fc.integer({ min: 0, max: 50 }).map((pct) => pct / 100),
      hasRework: fc.boolean(),
      reworkLimit: fc.integer({ min: 0, max: 3 }),
    })
    .map((params) => {
      const sources = params.sources.map((source, i) =>
        makeSource({ id: `src${String(i + 1)}`, params: source }),
      );

      const chain = [
        makeTimedStation('m1', params.joinCycle, params.joinFailure),
        ...params.stages.map((stage, i) =>
          makeStage(`s${String(i + 1)}`, stage),
        ),
        makeSplitter(params.splitCapacity, params.split),
      ];

      const [cycleA, cycleB] = params.parallelCycles;
      const rework = params.hasRework ? [makeStation({ id: 'rw1' })] : [];

      const links: [string, string][] = [
        ...sources.map((source): [string, string] => [source.id, 'm1']),
        ...chain
          .slice(1)
          .map((element, i): [string, string] => [
            itemAt(chain, i).id,
            element.id,
          ]),
        ['d1', 'pa'],
        ['d1', 'pb'],
        ['pa', 'q1'],
        ['pb', 'q1'],
        ['q1', 'snk1'],
        ['q1', 'scr1'],
        ...rework.flatMap((station): [string, string][] => [
          ['q1', station.id],
          [station.id, 'snk1'],
        ]),
      ];

      const plant = makeGraphPlant(
        [
          ...sources,
          ...chain,
          makeTimedStation('pa', cycleA),
          makeTimedStation('pb', cycleB),
          makeQualityCheck(
            params.qualityCycle,
            params.defectRate,
            params.hasRework,
          ),
          ...rework,
          makeSink(),
          makeScrap(),
        ],
        links,
        makeScenario({ durationSec: 3600 }),
      );

      return { ...plant, settings: { reworkLimit: params.reworkLimit } };
    });
}
