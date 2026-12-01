import type { PlantElement } from '@takt/plant-schema';
import { itemAt } from '../collections/item-at.js';
import { compilePlant } from '../model/compile-plant.js';
import { catchError } from '../tests/helpers/catch-error.js';
import { requireCompleted } from '../tests/helpers/require-completed.js';
import {
  passesPerLeftPart,
  scrapShare,
} from '../tests/helpers/indicator-ratios.js';
import { relativeError } from '../tests/helpers/relative-error.js';
import { sumTimeInWindowSec } from '../tests/helpers/time-in-window.js';
import {
  countUnaccountedParts,
  exitShare,
  exitTimesSec,
  selectLogEvents,
  selectConveyorEvents,
  selectPartIds,
  selectStationEvents,
} from '../tests/helpers/log-queries.js';
import { meanOverReplications } from '../tests/helpers/mean-over-replications.js';
import {
  makeBuffer,
  makeConveyor,
  makeDefaultLinePlant,
  makeFailingStation,
  makeFixedSource,
  makeFixedStation,
  makeGraphPlant,
  makeLinePlant,
  makeQualityStation,
  makePlant,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import type { RunOptions } from './run-options.js';
import { simulateReplication } from './simulate-replication.js';

const logged: RunOptions = { limits: testLimits, recordLog: true };

const plantA = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
    makeFixedStation({ cycleSec: 50 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 300 }),
);

const plantB = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 0 }),
    makeFixedStation({ cycleSec: 15 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 100 }),
);

const plantC = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 100 }),
    makeFixedStation({ id: 'm1', cycleSec: 10 }),
    makeFixedStation({ id: 'm2', cycleSec: 30 }),
    makeSink(),
  ],
  makeScenario({ durationSec: 300 }),
);

const joinElements: PlantElement[] = [
  {
    ...makeFixedSource({ id: 'src1', intervalSec: 20, queueCapacity: 5 }),
    pos: [0, 0],
  },
  {
    ...makeFixedSource({ id: 'src2', intervalSec: 30, queueCapacity: 5 }),
    pos: [0, 2],
  },
  { ...makeFixedStation({ cycleSec: 25 }), pos: [2, 0] },
  { ...makeSink(), pos: [4, 0] },
];

const reworkLoopPlant = makeGraphPlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
    makeQualityStation({
      id: 'm1',
      cycleSec: 5,
      defectRate: 1,
      good: 'snk1',
      rework: 'rw1',
      scrap: 'scr1',
    }),
    makeFixedStation({ id: 'rw1', cycleSec: 20 }),
    makeSink(),
    makeScrap(),
  ],
  [
    ['src1', 'm1'],
    ['m1', 'snk1'],
    ['m1', 'rw1'],
    ['m1', 'scr1'],
    ['rw1', 'm1'],
  ],
  makeScenario({ durationSec: 100 }),
);

const failingPlantElements: PlantElement[] = [
  makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
  makeFailingStation({ cycleSec: 80, timeToFailureSec: 150, repairSec: 30 }),
  makeSink(),
];

const repairPlantElements: PlantElement[] = [
  makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
  makeFailingStation({ cycleSec: 5, timeToFailureSec: 20, repairSec: 30 }),
  makeFixedStation({ id: 'm2', cycleSec: 25 }),
  makeSink(),
];

const stopAndRestartElements: PlantElement[] = [
  makeFixedSource({ intervalSec: 6, queueCapacity: 100 }),
  makeConveyor(),
  makeFixedStation({ cycleSec: 60 }),
  makeSink(),
];

const activeBottleneckPlant = makeLinePlant(
  [
    makeFixedSource({ intervalSec: 10, queueCapacity: 10_000 }),
    makeFixedStation({ id: 'm2', cycleSec: 52 }),
    makeBuffer({ params: { capacity: 10 } }),
    makeFailingStation({
      id: 'm3',
      cycleSec: 50,
      timeToFailureSec: 14_400,
      repairSec: 3600,
    }),
    makeSink(),
  ],
  makeScenario({ durationSec: 28_800 }),
);

const reworkTiePlant = makeGraphPlant(
  [
    makeFixedSource({ id: 'src1', intervalSec: 100, queueCapacity: 20 }),
    makeFixedSource({ id: 'src2', intervalSec: 110, queueCapacity: 20 }),
    makeQualityStation({
      id: 'm1',
      cycleSec: 10,
      defectRate: 1,
      good: 'snk1',
      rework: 'b1',
      scrap: 'scr1',
    }),
    makeBuffer({ params: { capacity: 10 } }),
    makeFixedStation({ id: 'm2', cycleSec: 10 }),
    makeSink(),
    makeScrap(),
  ],
  [
    ['src1', 'm1'],
    ['m1', 'snk1'],
    ['m1', 'b1'],
    ['m1', 'scr1'],
    ['src2', 'm2'],
    ['b1', 'm2'],
    ['m2', 'snk1'],
  ],
  makeScenario({ durationSec: 125 }),
);

describe('simulateReplication', () => {
  it('RN-SIM-013: a full source queue loses arrivals until the station frees a place', () => {
    const plant = plantA;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['snk1'])).toEqual([
      60, 110, 160, 210, 260,
    ]);
    expect(selectPartIds(result.log, 'lose')).toEqual([
      4, 5, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20, 22, 23, 24, 25, 27, 28,
      29,
    ]);
  });

  it('RN-SIM-013: an arrival with a queue of 0 passes when the station is free', () => {
    const plant = plantB;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectPartIds(result.log, 'start')).toEqual([1, 3, 5, 7, 9]);
    expect(selectPartIds(result.log, 'lose')).toEqual([2, 4, 6, 8]);
    expect(exitTimesSec(result.log, ['snk1'])).toEqual([25, 45, 65, 85]);
  });

  it('RN-SIM-014: a station whose next station is busy stays blocked', () => {
    const plant = plantC;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.log).toEqual(
      expect.arrayContaining([
        {
          tSec: 30,
          type: 'finish',
          stationId: 'm1',
          partId: 2,
          defective: false,
        },
        { tSec: 50, type: 'move', partId: 2, fromId: 'm1', toId: 'm2' },
      ]),
    );
    expect(exitTimesSec(result.log, ['snk1'])).toEqual([
      50, 80, 110, 140, 170, 200, 230, 260, 290,
    ]);
  });

  it('RN-SIM-014: a station before a full buffer stays blocked', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 100 }),
        makeFixedStation({ id: 'm1', cycleSec: 10 }),
        makeBuffer({ id: 'b1', params: { capacity: 1 } }),
        makeFixedStation({ id: 'm2', cycleSec: 30 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.log).toEqual(
      expect.arrayContaining([
        {
          tSec: 40,
          type: 'finish',
          stationId: 'm1',
          partId: 3,
          defective: false,
        },
        { tSec: 50, type: 'move', partId: 3, fromId: 'm1', toId: 'b1' },
      ]),
    );
    expect(result.log).not.toContainEqual({
      tSec: 40,
      type: 'move',
      partId: 3,
      fromId: 'm1',
      toId: 'b1',
    });
  });

  it('RN-SIM-014: a station fed by two sources pulls the part that has waited longest, ties by connection order: src1 connected first', () => {
    const plant = makePlant({
      elements: joinElements,
      connections: [
        { id: 'c1', from: 'src1', to: 'm1', kind: 'direct' },
        { id: 'c2', from: 'src2', to: 'm1', kind: 'direct' },
        { id: 'c3', from: 'm1', to: 'snk1', kind: 'direct' },
      ],
      scenarios: [makeScenario({ durationSec: 120 })],
    });

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'start')).toEqual([
      { tSec: 20, type: 'start', stationId: 'm1', partId: 1 },
      { tSec: 45, type: 'start', stationId: 'm1', partId: 2 },
      { tSec: 70, type: 'start', stationId: 'm1', partId: 3 },
      { tSec: 95, type: 'start', stationId: 'm1', partId: 5 },
    ]);
  });

  it('RN-SIM-014: a station fed by two sources pulls the part that has waited longest, ties by connection order: src2 connected first', () => {
    const plant = makePlant({
      elements: joinElements,
      connections: [
        { id: 'c1', from: 'src2', to: 'm1', kind: 'direct' },
        { id: 'c2', from: 'src1', to: 'm1', kind: 'direct' },
        { id: 'c3', from: 'm1', to: 'snk1', kind: 'direct' },
      ],
      scenarios: [makeScenario({ durationSec: 120 })],
    });

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'start')).toEqual([
      { tSec: 20, type: 'start', stationId: 'm1', partId: 1 },
      { tSec: 45, type: 'start', stationId: 'm1', partId: 2 },
      { tSec: 70, type: 'start', stationId: 'm1', partId: 3 },
      { tSec: 95, type: 'start', stationId: 'm1', partId: 4 },
    ]);
  });

  it('RN-SIM-018: parts that become available at the same instant go to an idle station by connection order', () => {
    const plant = makePlant({
      elements: [
        {
          ...makeFixedSource({ id: 'src1', intervalSec: 30, queueCapacity: 5 }),
          pos: [0, 0],
        },
        {
          ...makeFixedSource({ id: 'src2', intervalSec: 30, queueCapacity: 5 }),
          pos: [0, 2],
        },
        { ...makeFixedStation({ cycleSec: 10 }), pos: [2, 0] },
        { ...makeSink(), pos: [4, 0] },
      ],
      connections: [
        { id: 'c1', from: 'src2', to: 'm1', kind: 'direct' },
        { id: 'c2', from: 'src1', to: 'm1', kind: 'direct' },
        { id: 'c3', from: 'm1', to: 'snk1', kind: 'direct' },
      ],
      scenarios: [makeScenario({ durationSec: 50 })],
    });

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'start')).toEqual([
      { tSec: 30, type: 'start', stationId: 'm1', partId: 2 },
      { tSec: 40, type: 'start', stationId: 'm1', partId: 1 },
    ]);
  });

  it('RN-SIM-018: an end of processing frees the place for an arrival at the same instant', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 0 }),
        makeFixedStation({ cycleSec: 30 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 100 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectPartIds(result.log, 'start')).toEqual([1, 2, 3]);
    expect(selectPartIds(result.log, 'lose')).toEqual([]);
  });

  it('RN-SIM-018: at the same instant, the log shows the end of processing before the arrival', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 0 }),
        makeFixedStation({ cycleSec: 30 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 61 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.log).toEqual([
      { tSec: 30, type: 'arrive', sourceId: 'src1', partId: 1 },
      { tSec: 30, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
      { tSec: 30, type: 'start', stationId: 'm1', partId: 1 },
      {
        tSec: 60,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 60, type: 'arrive', sourceId: 'src1', partId: 2 },
      { tSec: 60, type: 'move', partId: 1, fromId: 'm1', toId: 'snk1' },
      { tSec: 60, type: 'move', partId: 2, fromId: 'src1', toId: 'm1' },
      { tSec: 60, type: 'start', stationId: 'm1', partId: 2 },
    ]);
  });

  it('RN-SIM-018: the first arrival comes after the first interval', () => {
    const plant = plantA;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'arrive')[0]).toEqual({
      tSec: 10,
      type: 'arrive',
      sourceId: 'src1',
      partId: 1,
    });
  });

  it('RN-SIM-018: an exit exactly at the end of the shift is not counted', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
        makeFixedStation({ cycleSec: 20 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 30 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['snk1'])).toEqual([]);
  });

  it('RN-SIM-018: a zero cycle finishes at the same instant', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
        makeFixedStation({ cycleSec: 0 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 15 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.log).toEqual([
      { tSec: 10, type: 'arrive', sourceId: 'src1', partId: 1 },
      { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
      { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
      {
        tSec: 10,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 10, type: 'move', partId: 1, fromId: 'm1', toId: 'snk1' },
    ]);
  });

  it('UC-SIM-002: the n-th part leaves a fixed serial line at a + Σt + (n − 1)·max(a, t_max): (i) a = 60 s, no buffers', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 1000 }),
        makeFixedStation({ id: 'm1', cycleSec: 40 }),
        makeFixedStation({ id: 'm2', cycleSec: 56 }),
        makeFixedStation({ id: 'm3', cycleSec: 44 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 28_800 }),
    );

    const exits = exitTimesSec(
      requireCompleted(
        simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
      ).log,
      ['snk1'],
    );

    expect([exits.length, exits[0], exits[1], exits.at(-1)]).toEqual([
      477, 200, 260, 28_760,
    ]);
  });

  it('UC-SIM-002: the n-th part leaves a fixed serial line at a + Σt + (n − 1)·max(a, t_max): (ii) a = 30 s, no buffers', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 1000 }),
        makeFixedStation({ id: 'm1', cycleSec: 40 }),
        makeFixedStation({ id: 'm2', cycleSec: 56 }),
        makeFixedStation({ id: 'm3', cycleSec: 44 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 28_800 }),
    );

    const exits = exitTimesSec(
      requireCompleted(
        simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
      ).log,
      ['snk1'],
    );

    expect([exits.length, exits[0], exits[1], exits.at(-1)]).toEqual([
      512, 170, 226, 28_786,
    ]);
  });

  it('UC-SIM-002: the n-th part leaves a fixed serial line at a + Σt + (n − 1)·max(a, t_max): (iii) a = 30 s, buffers of 2', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 30, queueCapacity: 1000 }),
        makeFixedStation({ id: 'm1', cycleSec: 40 }),
        makeBuffer({ id: 'b1', params: { capacity: 2 } }),
        makeFixedStation({ id: 'm2', cycleSec: 56 }),
        makeBuffer({ id: 'b2', params: { capacity: 2 } }),
        makeFixedStation({ id: 'm3', cycleSec: 44 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 28_800 }),
    );

    const exits = exitTimesSec(
      requireCompleted(
        simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
      ).log,
      ['snk1'],
    );

    expect([exits.length, exits[0], exits[1], exits.at(-1)]).toEqual([
      512, 170, 226, 28_786,
    ]);
  });

  it('UC-SIM-002: stops with SIMULATION_LIMIT_EXCEEDED when the events and moves pass the limit', () => {
    const options: RunOptions = {
      limits: { ...testLimits, eventCount: 44 },
      recordLog: false,
    };
    const compiled = compilePlant(plantA, 'base', options);

    const error = catchError(() => simulateReplication(compiled, 0, options));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('UC-SIM-002: the event limit names its replication', () => {
    const options: RunOptions = {
      limits: { ...testLimits, eventCount: 44 },
      recordLog: false,
    };
    const compiled = compilePlant(plantA, 'base', options);

    const error = catchError(() => simulateReplication(compiled, 3, options));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 3 },
    });
  });

  it('UC-SIM-002: accepts a run whose events and moves reach exactly the limit', () => {
    const options: RunOptions = {
      limits: { ...testLimits, eventCount: 45 },
      recordLog: true,
    };
    const compiled = compilePlant(plantA, 'base', options);

    const result = requireCompleted(simulateReplication(compiled, 0, options));

    expect(exitTimesSec(result.log, ['snk1'])).toHaveLength(5);
  });

  it('UC-SIM-002: records no log unless asked', () => {
    const options: RunOptions = { limits: testLimits, recordLog: false };
    const compiled = compilePlant(plantA, 'base', options);

    const result = requireCompleted(simulateReplication(compiled, 0, options));

    expect(result.log).toBeNull();
  });

  it('UC-SIM-002: the final state lists the parts in the line, the station states and the next arrival', () => {
    const compiled = compilePlant(plantA, 'base', logged);

    const result = requireCompleted(simulateReplication(compiled, 3, logged));

    expect(result).toMatchObject({
      replication: 3,
      finalState: {
        parts: [
          { partId: 21, elementId: 'src1', arrivalSec: 210 },
          { partId: 26, elementId: 'src1', arrivalSec: 260 },
          { partId: 16, elementId: 'm1', arrivalSec: 160 },
        ],
        stations: [{ elementId: 'm1', status: 'busy', remainingSec: 10 }],
        sources: [{ elementId: 'src1', nextArrivalSec: 300 }],
      },
    });
  });

  it('UC-SIM-002: the final state gives each station busy, blocked or starved', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 100 }),
        makeFixedStation({ id: 'm1', cycleSec: 10 }),
        makeFixedStation({ id: 'm2', cycleSec: 30 }),
        makeFixedStation({ id: 'm3', cycleSec: 1 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 305 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.finalState.stations).toEqual([
      {
        elementId: 'm1',
        status: 'blocked',
        remainingSec: null,
        repairRemainingSec: null,
        nextFailureSec: null,
      },
      {
        elementId: 'm2',
        status: 'busy',
        remainingSec: 15,
        repairRemainingSec: null,
        nextFailureSec: null,
      },
      {
        elementId: 'm3',
        status: 'starved',
        remainingSec: null,
        repairRemainingSec: null,
        nextFailureSec: null,
      },
    ]);
  });

  it('RN-EDT-003: a source, a station and a sink with the editor defaults run', () => {
    const plant = makeDefaultLinePlant();

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['snk1']).length).toBeGreaterThan(0);
  });

  it('RN-SIM-013: WIP and lead time count the source queue: throughput 60 per hour, WIP 2.8, lead time 114 s', () => {
    const plant = plantA;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators).toMatchObject({
      throughputPerHour: 60,
      wipAverage: 2.8,
      leadTimeAverageSec: 114,
      exitCount: 5,
    });
  });

  it('RN-SIM-013: counts 29 arrivals and 21 lost', () => {
    const plant = plantA;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators).toMatchObject({
      arrivalCount: 29,
      lostArrivalCount: 21,
      sources: [{ elementId: 'src1', arrivalCount: 29, lostArrivalCount: 21 }],
    });
  });

  it('UC-SIM-002: series slices of 60 s give exits, WIP and lead time, with null when nothing left', () => {
    const plant = plantA;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.series).toEqual([
      {
        startSec: 0,
        endSec: 60,
        exitCount: 0,
        wipAverage: 2,
        leadTimeAverageSec: null,
      },
      {
        startSec: 60,
        endSec: 120,
        exitCount: 2,
        wipAverage: 3,
        leadTimeAverageSec: 70,
      },
      {
        startSec: 120,
        endSec: 180,
        exitCount: 1,
        wipAverage: 3,
        leadTimeAverageSec: 130,
      },
      {
        startSec: 180,
        endSec: 240,
        exitCount: 1,
        wipAverage: 3,
        leadTimeAverageSec: 150,
      },
      {
        startSec: 240,
        endSec: 300,
        exitCount: 1,
        wipAverage: 3,
        leadTimeAverageSec: 150,
      },
    ]);
  });

  it('UC-SIM-002: the last slice is shorter when the duration is not a multiple of 60 s', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
        makeFixedStation({ cycleSec: 50 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 90 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.series).toEqual([
      {
        startSec: 0,
        endSec: 60,
        exitCount: 0,
        wipAverage: 2,
        leadTimeAverageSec: null,
      },
      {
        startSec: 60,
        endSec: 90,
        exitCount: 1,
        wipAverage: 3,
        leadTimeAverageSec: 50,
      },
    ]);
  });

  it('RN-SIM-014: busy, blocked and starved ratios of a blocked station', () => {
    const plant = plantC;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators.stations).toMatchObject([
      {
        elementId: 'm1',
        busyRatio: 110 / 300,
        blockedRatio: 180 / 300,
        starvedRatio: 10 / 300,
      },
      {
        elementId: 'm2',
        busyRatio: 280 / 300,
        blockedRatio: 0,
        starvedRatio: 20 / 300,
      },
    ]);
  });

  it('RN-SIM-014: busy and starved ratios of a station that waits for parts', () => {
    const plant = plantB;

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators.stations).toMatchObject([
      {
        elementId: 'm1',
        busyRatio: 70 / 100,
        blockedRatio: 0,
        starvedRatio: 30 / 100,
      },
    ]);
  });

  it('UC-SIM-002: lead time is null when no part leaves', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 2 }),
        makeFixedStation({ cycleSec: 400 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 300 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators).toMatchObject({
      throughputPerHour: 0,
      exitCount: 0,
      leadTimeAverageSec: null,
    });
    expect(result.series).toMatchObject([
      { leadTimeAverageSec: null },
      { leadTimeAverageSec: null },
      { leadTimeAverageSec: null },
      { leadTimeAverageSec: null },
      { leadTimeAverageSec: null },
    ]);
  });

  it('UC-SIM-002: the time of every part inside the shift equals the WIP area (Little 2011, LL.2)', () => {
    const plant = makeLinePlant(
      [
        makeSource(),
        makeStation({
          id: 'm1',
          params: {
            ...makeStation().params,
            cycle: { dist: 'exponential', meanSec: 50 },
          },
        }),
        makeBuffer({ id: 'b1', params: { capacity: 5 } }),
        makeStation({
          id: 'm2',
          params: {
            ...makeStation().params,
            cycle: { dist: 'triangular', minSec: 30, modeSec: 40, maxSec: 55 },
          },
        }),
        makeSink(),
      ],
      makeScenario({ durationSec: 28_800 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(
      relativeError(
        sumTimeInWindowSec(result.log, ['snk1'], 28_800),
        result.indicators.wipAverage * 28_800,
      ),
    ).toBeLessThan(1e-9);
  });

  it('RN-SIM-019: shortest queue sends the part to the destination holding fewest parts, ties by connection order, only to one with room', () => {
    const plant = makeGraphPlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'fixed', valueSec: 10 },
            queueCapacity: 10,
          },
          routing: { rule: 'shortestQueue' },
        }),
        makeFixedStation({ id: 'mA', cycleSec: 25 }),
        makeFixedStation({ id: 'mB', cycleSec: 25 }),
        makeSink(),
      ],
      [
        ['src1', 'mA'],
        ['src1', 'mB'],
        ['mA', 'snk1'],
        ['mB', 'snk1'],
      ],
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'start')).toEqual([
      { tSec: 10, type: 'start', stationId: 'mA', partId: 1 },
      { tSec: 20, type: 'start', stationId: 'mB', partId: 2 },
      { tSec: 35, type: 'start', stationId: 'mA', partId: 3 },
      { tSec: 45, type: 'start', stationId: 'mB', partId: 4 },
    ]);
  });

  it('RN-SIM-019: a sink among shortest-queue destinations always has room', () => {
    const plant = makeGraphPlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'fixed', valueSec: 10 },
            queueCapacity: 10,
          },
          routing: { rule: 'shortestQueue' },
        }),
        makeFixedStation({ cycleSec: 100 }),
        makeSink(),
      ],
      [
        ['src1', 'm1'],
        ['src1', 'snk1'],
        ['m1', 'snk1'],
      ],
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toEqual([
      { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
      { tSec: 20, type: 'move', partId: 2, fromId: 'src1', toId: 'snk1' },
      { tSec: 30, type: 'move', partId: 3, fromId: 'src1', toId: 'snk1' },
      { tSec: 40, type: 'move', partId: 4, fromId: 'src1', toId: 'snk1' },
      { tSec: 50, type: 'move', partId: 5, fromId: 'src1', toId: 'snk1' },
    ]);
  });

  it('RN-SIM-019: a part waits for the destination it drew', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeBuffer({
          params: { capacity: 5 },
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'm1', sharePct: 50 },
              { to: 'm2', sharePct: 50 },
            ],
          },
        }),
        makeFixedStation({ id: 'm1', cycleSec: 1000 }),
        makeFixedStation({ id: 'm2', cycleSec: 1 }),
        makeSink(),
      ],
      [
        ['src1', 'b1'],
        ['b1', 'm1'],
        ['b1', 'm2'],
        ['m1', 'snk1'],
        ['m2', 'snk1'],
      ],
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', options), 0, options),
    );

    expect(result.indicators.throughputPerHour).toBeLessThan(30);
  });

  it('RN-SIM-019: a part keeps the destination it drew while other parts enter its buffer', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeBuffer({
          params: { capacity: 5 },
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'm1', sharePct: 50 },
              { to: 'm2', sharePct: 50 },
            ],
          },
        }),
        makeFixedStation({ id: 'm1', cycleSec: 1000 }),
        makeFixedStation({ id: 'm2', cycleSec: 1 }),
        makeSink(),
      ],
      [
        ['src1', 'b1'],
        ['b1', 'm1'],
        ['b1', 'm2'],
        ['m1', 'snk1'],
        ['m2', 'snk1'],
      ],
      makeScenario({ durationSec: 1200 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toContainEqual({
      tSec: 1010,
      type: 'move',
      partId: 2,
      fromId: 'b1',
      toId: 'm1',
    });
  });

  it('RN-SIM-005: percentage routing splits 70/30 within the 95% interval', () => {
    const plant = makeGraphPlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'fixed', valueSec: 10 },
            queueCapacity: 20,
          },
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'snkA', sharePct: 70 },
              { to: 'snkB', sharePct: 30 },
            ],
          },
        }),
        makeSink({ id: 'snkA' }),
        makeSink({ id: 'snkB' }),
      ],
      [
        ['src1', 'snkA'],
        ['src1', 'snkB'],
      ],
      makeScenario({ durationSec: 100_800 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitShare(result.log, 'snkA', ['snkA', 'snkB'])).toBeGreaterThan(
      0.691,
    );
    expect(exitShare(result.log, 'snkA', ['snkA', 'snkB'])).toBeLessThan(0.709);
  });

  it('UC-SIM-002: parts sent to a scrap count as scrap, not throughput', () => {
    const plant = makeGraphPlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'fixed', valueSec: 10 },
            queueCapacity: 20,
          },
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'snk1', sharePct: 50 },
              { to: 'scr1', sharePct: 50 },
            ],
          },
        }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'snk1'],
        ['src1', 'scr1'],
      ],
      makeScenario({ durationSec: 3600 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(
      countUnaccountedParts(
        result.log,
        ['snk1', 'scr1'],
        result.finalState.parts.length,
      ),
    ).toBe(0);
    expect(result.indicators.scrapCount).toBe(
      exitTimesSec(result.log, ['scr1']).length,
    );
    expect(result.indicators.exitCount).toBe(
      exitTimesSec(result.log, ['snk1']).length,
    );
  });

  it('RN-SIM-019: a station without defects may route by percentage', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeStation({
          params: {
            ...makeFixedStation({ cycleSec: 5 }).params,
          },
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'snkA', sharePct: 50 },
              { to: 'snkB', sharePct: 50 },
            ],
          },
        }),
        makeSink({ id: 'snkA' }),
        makeSink({ id: 'snkB' }),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snkA'],
        ['m1', 'snkB'],
      ],
      makeScenario({ durationSec: 3600 }),
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', options), 0, options),
    );

    expect(result.indicators.exitCount).toBe(359);
  });

  it('UC-SIM-002: a part moving back and forth at one instant stops with SIMULATION_LIMIT_EXCEEDED', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeBuffer({ params: { capacity: 1 } }),
        makeBuffer({
          id: 'b2',
          params: { capacity: 1 },
          routing: { rule: 'shortestQueue' },
        }),
        makeSink(),
      ],
      [
        ['src1', 'b1'],
        ['b1', 'b2'],
        ['b2', 'b1'],
        ['b2', 'snk1'],
      ],
      makeScenario({ durationSec: 60 }),
    );
    const options: RunOptions = {
      limits: { ...testLimits, eventCount: 1000 },
      recordLog: false,
    };
    const compiled = compilePlant(plant, 'base', options);

    const error = catchError(() => simulateReplication(compiled, 0, options));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('RN-SIM-006: a part goes to scrap at the defect after its last allowed rework, counting reworks across stations', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 1000, queueCapacity: 20 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 10,
          defectRate: 1,
          good: 'snk1',
          rework: 'm2',
          scrap: 'scr1',
        }),
        makeQualityStation({
          id: 'm2',
          cycleSec: 10,
          defectRate: 1,
          good: 'snk1',
          rework: 'm3',
          scrap: 'scr1',
        }),
        makeQualityStation({
          id: 'm3',
          cycleSec: 10,
          defectRate: 1,
          good: 'snk1',
          rework: 'm4',
          scrap: 'scr1',
        }),
        makeFixedStation({ id: 'm4', cycleSec: 10 }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'm2'],
        ['m1', 'scr1'],
        ['m2', 'snk1'],
        ['m2', 'm3'],
        ['m2', 'scr1'],
        ['m3', 'snk1'],
        ['m3', 'm4'],
        ['m3', 'scr1'],
        ['m4', 'snk1'],
      ],
      makeScenario({ durationSec: 1500 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toEqual([
      { tSec: 1000, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
      { tSec: 1010, type: 'move', partId: 1, fromId: 'm1', toId: 'm2' },
      { tSec: 1020, type: 'move', partId: 1, fromId: 'm2', toId: 'm3' },
      { tSec: 1030, type: 'move', partId: 1, fromId: 'm3', toId: 'scr1' },
    ]);
    expect(result.indicators).toMatchObject({
      reworkCount: 2,
      scrapCount: 1,
      exitCount: 0,
    });
  });

  it('RN-SIM-006: a defective part goes to scrap at once without a rework exit', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 20 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 10,
          defectRate: 1,
          good: 'snk1',
          rework: null,
          scrap: 'scr1',
        }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'scr1'],
      ],
      makeScenario({ durationSec: 150 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['scr1'])).toEqual([110]);
  });

  it('RN-SIM-006: a defective part goes to scrap at once with a rework limit of 0', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 20 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 10,
          defectRate: 1,
          good: 'snk1',
          rework: 'm2',
          scrap: 'scr1',
        }),
        makeFixedStation({ id: 'm2', cycleSec: 10 }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'm2'],
        ['m1', 'scr1'],
        ['m2', 'snk1'],
      ],
      makeScenario({
        durationSec: 150,
        overrides: [{ param: 'reworkLimit', value: 0 }],
      }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['scr1'])).toEqual([110]);
  });

  it('RN-SIM-004: a quality rule with a defect rate of 0 sends every part to the good exit', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 5,
          defectRate: 0,
          good: 'snk1',
          rework: null,
          scrap: 'scr1',
        }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'scr1'],
      ],
      makeScenario({ durationSec: 3600 }),
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', options), 0, options),
    );

    expect(result.indicators).toMatchObject({
      exitCount: 359,
      scrapCount: 0,
      stations: [{ elementId: 'm1', finishCount: 359, defectCount: 0 }],
    });
  });

  it('RN-SIM-018: on a tie, a part that was reworked is pulled first', () => {
    const result = requireCompleted(
      simulateReplication(
        compilePlant(reworkTiePlant, 'base', logged),
        0,
        logged,
      ),
    );

    expect(selectLogEvents(result.log, 'start')).toEqual([
      { tSec: 100, type: 'start', stationId: 'm1', partId: 1 },
      { tSec: 110, type: 'start', stationId: 'm2', partId: 1 },
      { tSec: 120, type: 'start', stationId: 'm2', partId: 2 },
    ]);
  });

  it('RN-SIM-006: a rework exit through a buffer counts the rework', () => {
    const result = requireCompleted(
      simulateReplication(
        compilePlant(reworkTiePlant, 'base', logged),
        0,
        logged,
      ),
    );

    expect(result.indicators.reworkCount).toBe(1);
  });

  it('RN-SIM-006: passes per part follow (1 − p^(n+1))/(1 − p) and scrap p^(n+1)', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 20 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 10,
          defectRate: 0.5,
          good: 'snk1',
          rework: 'brw1',
          scrap: 'scr1',
        }),
        makeBuffer({ id: 'brw1', params: { capacity: 10_000 } }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'brw1'],
        ['m1', 'scr1'],
        ['brw1', 'm1'],
      ],
      makeScenario({ durationSec: 1_008_000 }),
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', options), 0, options),
    );

    expect(passesPerLeftPart(result.indicators, 'm1')).toBeGreaterThan(1.733);
    expect(passesPerLeftPart(result.indicators, 'm1')).toBeLessThan(1.767);
    expect(scrapShare(result.indicators)).toBeGreaterThan(0.1184);
    expect(scrapShare(result.indicators)).toBeLessThan(0.1316);
  });

  it('RN-SIM-017: a rework loop with blocking deadlocks at 35 s in m1 and rw1', () => {
    const result = simulateReplication(
      compilePlant(reworkLoopPlant, 'base', logged),
      0,
      logged,
    );

    expect(result).toMatchObject({
      outcome: 'deadlocked',
      replication: 0,
      deadlock: { tSec: 35, elementIds: ['m1', 'rw1'] },
    });
  });

  it('RN-SIM-017: buffers that fill each other at an arrival instant deadlock', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ id: 'src1', intervalSec: 10, queueCapacity: 20 }),
        makeFixedSource({ id: 'src2', intervalSec: 10, queueCapacity: 20 }),
        makeBuffer({ params: { capacity: 1 } }),
        makeBuffer({
          id: 'b2',
          params: { capacity: 1 },
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'b1', sharePct: 50 },
              { to: 'snk1', sharePct: 50 },
            ],
          },
        }),
        makeSink(),
      ],
      [
        ['src1', 'b1'],
        ['src2', 'b1'],
        ['b1', 'b2'],
        ['b2', 'b1'],
        ['b2', 'snk1'],
      ],
      makeScenario({ durationSec: 3600 }),
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = simulateReplication(
      compilePlant(plant, 'base', options),
      0,
      options,
    );

    expect(result).toMatchObject({
      outcome: 'deadlocked',
      deadlock: { elementIds: ['b1', 'b2'] },
    });
  });

  it('RN-SIM-017: a shortest-queue buffer whose every destination is stuck is part of the deadlock', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 5,
          defectRate: 1,
          good: 'snk1',
          rework: 'b1',
          scrap: 'scr1',
        }),
        makeBuffer({
          params: { capacity: 1 },
          routing: { rule: 'shortestQueue' },
        }),
        makeFixedStation({ id: 'm2', cycleSec: 50 }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'b1'],
        ['m1', 'scr1'],
        ['b1', 'm1'],
        ['b1', 'm2'],
        ['m2', 'b1'],
      ],
      makeScenario({
        durationSec: 100,
        overrides: [{ param: 'reworkLimit', value: 10 }],
      }),
    );

    const result = simulateReplication(
      compilePlant(plant, 'base', logged),
      0,
      logged,
    );

    expect(result).toMatchObject({
      outcome: 'deadlocked',
      deadlock: { tSec: 75, elementIds: ['m1', 'b1', 'm2'] },
    });
  });

  it('RN-SIM-017: a deadlocked replication returns no log when none was asked', () => {
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = simulateReplication(
      compilePlant(reworkLoopPlant, 'base', options),
      0,
      options,
    );

    expect(result.log).toBeNull();
  });

  it('RN-SIM-017: a deadlocked replication returns its log up to the deadlock', () => {
    const result = simulateReplication(
      compilePlant(reworkLoopPlant, 'base', logged),
      0,
      logged,
    );

    expect(result.log?.at(-1)).toEqual({
      tSec: 35,
      type: 'finish',
      stationId: 'rw1',
      partId: 1,
      defective: false,
    });
  });

  it('RN-SIM-015: a failure interrupts processing and the part finishes the remainder after the repair', () => {
    const plant = makeLinePlant(
      failingPlantElements,
      makeScenario({ durationSec: 400 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectStationEvents(result.log, 'm1')).toEqual([
      { tSec: 100, type: 'start', stationId: 'm1', partId: 1 },
      { tSec: 150, type: 'fail', stationId: 'm1' },
      { tSec: 180, type: 'repair', stationId: 'm1' },
      {
        tSec: 210,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 210, type: 'start', stationId: 'm1', partId: 2 },
      {
        tSec: 290,
        type: 'finish',
        stationId: 'm1',
        partId: 2,
        defective: false,
      },
      { tSec: 300, type: 'start', stationId: 'm1', partId: 3 },
      { tSec: 330, type: 'fail', stationId: 'm1' },
      { tSec: 360, type: 'repair', stationId: 'm1' },
    ]);
  });

  it('RN-SIM-015: a station under repair counts as down: busy 0.575, down 0.15, starved 0.275', () => {
    const plant = makeLinePlant(
      failingPlantElements,
      makeScenario({ durationSec: 400 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators).toMatchObject({
      exitCount: 2,
      stations: [
        {
          elementId: 'm1',
          busyRatio: 230 / 400,
          blockedRatio: 0,
          starvedRatio: 110 / 400,
          downRatio: 60 / 400,
        },
      ],
    });
  });

  it("RN-SIM-020: a station's active ratio is its busy and down time over the shift", () => {
    const plant = makeLinePlant(
      failingPlantElements,
      makeScenario({ durationSec: 400 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(itemAt(result.indicators.stations, 0).activeRatio).toBe(290 / 400);
  });

  it.each([
    {
      durationSec: 400,
      station: {
        elementId: 'm1',
        status: 'busy',
        remainingSec: 10,
        repairRemainingSec: null,
        nextFailureSec: 510,
      },
    },
    {
      durationSec: 340,
      station: {
        elementId: 'm1',
        status: 'down',
        remainingSec: 50,
        repairRemainingSec: 20,
        nextFailureSec: null,
      },
    },
  ])(
    'UC-SIM-002: the final state shows the repair and the processing left: $durationSec s',
    ({ durationSec, station }) => {
      const plant = makeLinePlant(
        failingPlantElements,
        makeScenario({ durationSec }),
      );

      const result = requireCompleted(
        simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
      );

      expect(result.finalState.stations).toEqual([station]);
    },
  );

  it('UC-SIM-002: the final state of a station under repair with no part shows no processing left', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
        makeFailingStation({
          cycleSec: 10,
          timeToFailureSec: 60,
          repairSec: 30,
        }),
        makeSink(),
      ],
      makeScenario({ durationSec: 80 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.finalState.stations).toEqual([
      {
        elementId: 'm1',
        status: 'down',
        remainingSec: null,
        repairRemainingSec: 10,
        nextFailureSec: null,
      },
    ]);
  });

  it('RN-SIM-015: a part that finishes at the instant of a failure counts at that instant and leaves at the end of the repair', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
        makeFailingStation({
          cycleSec: 50,
          timeToFailureSec: 60,
          repairSec: 30,
        }),
        makeSink(),
      ],
      makeScenario({ durationSec: 120 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectStationEvents(result.log, 'm1')).toEqual([
      { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
      {
        tSec: 60,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 60, type: 'fail', stationId: 'm1' },
      { tSec: 90, type: 'repair', stationId: 'm1' },
      { tSec: 90, type: 'start', stationId: 'm1', partId: 2 },
    ]);
    expect(exitTimesSec(result.log, ['snk1'])).toEqual([90]);
    expect(result.indicators.stations[0]?.finishCount).toBe(1);
  });

  it('RN-SIM-015: no part enters a station under repair', () => {
    const plant = makeLinePlant(
      repairPlantElements,
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectStationEvents(result.log, 'm1')).toEqual([
      { tSec: 10, type: 'start', stationId: 'm1', partId: 1 },
      {
        tSec: 15,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 20, type: 'fail', stationId: 'm1' },
      { tSec: 50, type: 'repair', stationId: 'm1' },
      { tSec: 50, type: 'start', stationId: 'm1', partId: 2 },
      {
        tSec: 55,
        type: 'finish',
        stationId: 'm1',
        partId: 2,
        defective: false,
      },
      { tSec: 55, type: 'start', stationId: 'm1', partId: 3 },
    ]);
  });

  it('RN-SIM-015: a finished part stays in a station under repair, even when the next station frees', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
        makeFailingStation({
          cycleSec: 5,
          timeToFailureSec: 30,
          repairSec: 30,
        }),
        makeFixedStation({ id: 'm2', cycleSec: 25 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 70 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toEqual([
      { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'm1' },
      { tSec: 15, type: 'move', partId: 1, fromId: 'm1', toId: 'm2' },
      { tSec: 20, type: 'move', partId: 2, fromId: 'src1', toId: 'm1' },
      { tSec: 40, type: 'move', partId: 1, fromId: 'm2', toId: 'snk1' },
      { tSec: 60, type: 'move', partId: 2, fromId: 'm1', toId: 'm2' },
      { tSec: 60, type: 'move', partId: 3, fromId: 'src1', toId: 'm1' },
    ]);
  });

  it('RN-SIM-015: a repair of 0 s returns the station to its state at the same instant', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
        makeFailingStation({
          cycleSec: 80,
          timeToFailureSec: 150,
          repairSec: 0,
        }),
        makeSink(),
      ],
      makeScenario({ durationSec: 400 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectStationEvents(result.log, 'm1')).toEqual([
      { tSec: 100, type: 'start', stationId: 'm1', partId: 1 },
      { tSec: 150, type: 'fail', stationId: 'm1' },
      { tSec: 150, type: 'repair', stationId: 'm1' },
      {
        tSec: 180,
        type: 'finish',
        stationId: 'm1',
        partId: 1,
        defective: false,
      },
      { tSec: 200, type: 'start', stationId: 'm1', partId: 2 },
      {
        tSec: 280,
        type: 'finish',
        stationId: 'm1',
        partId: 2,
        defective: false,
      },
      { tSec: 300, type: 'fail', stationId: 'm1' },
      { tSec: 300, type: 'repair', stationId: 'm1' },
      { tSec: 300, type: 'start', stationId: 'm1', partId: 3 },
      {
        tSec: 380,
        type: 'finish',
        stationId: 'm1',
        partId: 3,
        defective: false,
      },
    ]);
  });

  it('UC-SIM-002: endless failures and repairs stop with SIMULATION_LIMIT_EXCEEDED', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
        makeStation({
          params: {
            cycle: { dist: 'fixed', valueSec: 50 },
            idealCycleSec: 50,
            defectRate: 0,
            failure: {
              timeToFailure: { dist: 'exponential', meanSec: 0.001 },
              repairTime: { dist: 'fixed', valueSec: 0 },
            },
          },
        }),
        makeSink(),
      ],
      makeScenario({ durationSec: 60 }),
    );
    const options: RunOptions = {
      limits: { ...testLimits, eventCount: 1000 },
      recordLog: false,
    };
    const compiled = compilePlant(plant, 'base', options);

    const error = catchError(() => simulateReplication(compiled, 0, options));

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('RN-SIM-017: a station under repair is not counted as stuck: the deadlock is found when the repair ends', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 5,
          defectRate: 1,
          good: 'snk1',
          rework: 'rw1',
          scrap: 'scr1',
        }),
        makeFailingStation({
          id: 'rw1',
          cycleSec: 20,
          timeToFailureSec: 35,
          repairSec: 10,
        }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'rw1'],
        ['m1', 'scr1'],
        ['rw1', 'm1'],
      ],
      makeScenario({ durationSec: 100 }),
    );

    const result = simulateReplication(
      compilePlant(plant, 'base', logged),
      0,
      logged,
    );

    expect(result).toMatchObject({
      outcome: 'deadlocked',
      deadlock: { tSec: 45, elementIds: ['m1', 'rw1'] },
    });
  });

  it('UC-SIM-002: availability over 1000 shifts of 480 min matches 0.94291 with MTBF 240 min and MTTR 15 min (calendar clock)', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 3600, queueCapacity: 10 }),
        makeStation({
          params: {
            cycle: { dist: 'fixed', valueSec: 50 },
            idealCycleSec: 50,
            defectRate: 0,
            failure: {
              timeToFailure: { dist: 'exponential', meanSec: 14_400 },
              repairTime: { dist: 'exponential', meanSec: 900 },
            },
          },
        }),
        makeSink(),
      ],
      makeScenario({ durationSec: 28_800 }),
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const meanAvailability = meanOverReplications(
      compilePlant(plant, 'base', options),
      1000,
      options,
      (result) => itemAt(result.indicators.stations, 0).oee.availability,
    );

    expect(meanAvailability).toBeGreaterThan(0.93921);
    expect(meanAvailability).toBeLessThan(0.94661);
  });

  it('RN-SIM-020: OEE of a station with failures is 0.85 × 0.47 × 1 = 0.4', () => {
    const plant = makeLinePlant(
      failingPlantElements,
      makeScenario({ durationSec: 400 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators.oee?.availability).toBeCloseTo(0.85, 12);
    expect(result.indicators.oee?.performance).toBeCloseTo(160 / 340, 12);
    expect(result.indicators.oee?.quality).toBe(1);
    expect(result.indicators.oee?.oee).toBeCloseTo(0.4, 12);
  });

  it('RN-SIM-020: the bottleneck is the highest active fraction, not the highest utilization', () => {
    const options: RunOptions = { limits: testLimits, recordLog: false };
    const compiled = compilePlant(activeBottleneckPlant, 'base', options);

    const result = requireCompleted(simulateReplication(compiled, 0, options));

    expect(result.indicators.bottleneckId).toBe('m3');
    expect(itemAt(result.indicators.stations, 0).busyRatio).toBeGreaterThan(
      itemAt(result.indicators.stations, 1).busyRatio,
    );
  });

  it("RN-SIM-020: the line OEE is the bottleneck's, even when it is not the first station", () => {
    const options: RunOptions = { limits: testLimits, recordLog: false };
    const compiled = compilePlant(activeBottleneckPlant, 'base', options);

    const result = requireCompleted(simulateReplication(compiled, 0, options));

    expect(result.indicators.oee).toEqual(
      itemAt(result.indicators.stations, 1).oee,
    );
  });

  it('RN-SIM-020: a station counts its defective finishes, and its quality falls with them', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 10,
          defectRate: 1,
          good: 'snk1',
          rework: null,
          scrap: 'scr1',
        }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'scr1'],
      ],
      makeScenario({ durationSec: 300 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators.stations).toMatchObject([
      { finishCount: 2, defectCount: 2, oee: { quality: 0, oee: 0 } },
    ]);
  });

  it('RN-SIM-020: stations with the same active time tie to the first in the plant, whatever the rounding of their ratios', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ id: 'src1', intervalSec: 500, queueCapacity: 10 }),
        makeFixedSource({ id: 'src2', intervalSec: 500, queueCapacity: 10 }),
        makeFixedStation({ id: 'm1', cycleSec: 300 }),
        makeFailingStation({
          id: 'm2',
          cycleSec: 100,
          timeToFailureSec: 700,
          repairSec: 200,
        }),
        makeSink(),
      ],
      [
        ['src1', 'm1'],
        ['src2', 'm2'],
        ['m1', 'snk1'],
        ['m2', 'snk1'],
      ],
      makeScenario({ durationSec: 1000 }),
    );
    const options: RunOptions = { limits: testLimits, recordLog: false };

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', options), 0, options),
    );

    expect(result.indicators.bottleneckId).toBe('m1');
  });

  it('RN-SIM-020: a plant without stations has no bottleneck and no line OEE', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
        makeBuffer(),
        makeSink(),
      ],
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.indicators).toMatchObject({ bottleneckId: null, oee: null });
  });

  it('RN-SIM-016: a part crosses 5 m at 10 m/min in 30 s', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 100, queueCapacity: 10 }),
        makeConveyor(),
        makeSink(),
      ],
      makeScenario({ durationSec: 200 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['snk1'])).toEqual([130]);
  });

  it('RN-SIM-016: parts enter a conveyor every 6 s of belt movement', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 1, queueCapacity: 100 }),
        makeConveyor(),
        makeSink(),
      ],
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['snk1'])).toEqual([31, 37, 43, 49, 55]);
  });

  it('RN-SIM-016: a belt that stops and restarts keeps the spacing', () => {
    const plant = makeLinePlant(
      stopAndRestartElements,
      makeScenario({ durationSec: 120 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectConveyorEvents(result.log, 'cv1')).toEqual([
      { tSec: 42, type: 'conveyorStop', conveyorId: 'cv1' },
      { tSec: 96, type: 'conveyorStart', conveyorId: 'cv1' },
      { tSec: 102, type: 'conveyorStop', conveyorId: 'cv1' },
    ]);
    expect(selectLogEvents(result.log, 'move')).toContainEqual({
      tSec: 96,
      type: 'move',
      partId: 7,
      fromId: 'src1',
      toId: 'cv1',
    });
  });

  it('RN-SIM-016: a belt that stops right after an entry keeps the spacing for the next one', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
        makeConveyor(),
        makeFixedStation({ cycleSec: 100 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 150 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toEqual([
      { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'cv1' },
      { tSec: 20, type: 'move', partId: 2, fromId: 'src1', toId: 'cv1' },
      { tSec: 30, type: 'move', partId: 3, fromId: 'src1', toId: 'cv1' },
      { tSec: 40, type: 'move', partId: 4, fromId: 'src1', toId: 'cv1' },
      { tSec: 40, type: 'move', partId: 1, fromId: 'cv1', toId: 'm1' },
      { tSec: 50, type: 'move', partId: 5, fromId: 'src1', toId: 'cv1' },
      { tSec: 140, type: 'move', partId: 1, fromId: 'm1', toId: 'snk1' },
      { tSec: 140, type: 'move', partId: 2, fromId: 'cv1', toId: 'm1' },
      { tSec: 146, type: 'move', partId: 6, fromId: 'src1', toId: 'cv1' },
    ]);
  });

  it('RN-SIM-016: an empty belt moves again when its last part leaves', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 100 }),
        makeFixedStation({ id: 'm0', cycleSec: 200 }),
        makeConveyor(),
        makeFixedStation({ id: 'm1', cycleSec: 300 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 600 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectConveyorEvents(result.log, 'cv1')).toEqual([
      { tSec: 440, type: 'conveyorStop', conveyorId: 'cv1' },
      { tSec: 540, type: 'conveyorStart', conveyorId: 'cv1' },
    ]);
    expect(result.finalState.conveyors).toEqual([
      {
        elementId: 'cv1',
        running: true,
        partRemainingSec: [],
        nextEntryInSec: 0,
      },
    ]);
  });

  it('RN-SIM-016: a conveyor of capacity 1 takes the next part only when the previous one leaves its end', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 20 }),
        makeConveyor({ params: { lengthM: 5, speedMPerMin: 10, capacity: 1 } }),
        makeFixedStation({ cycleSec: 100 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 150 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toEqual([
      { tSec: 10, type: 'move', partId: 1, fromId: 'src1', toId: 'cv1' },
      { tSec: 40, type: 'move', partId: 1, fromId: 'cv1', toId: 'm1' },
      { tSec: 40, type: 'move', partId: 2, fromId: 'src1', toId: 'cv1' },
      { tSec: 140, type: 'move', partId: 1, fromId: 'm1', toId: 'snk1' },
      { tSec: 140, type: 'move', partId: 2, fromId: 'cv1', toId: 'm1' },
      { tSec: 140, type: 'move', partId: 3, fromId: 'src1', toId: 'cv1' },
    ]);
  });

  it('UC-SIM-002: a fixed conveyor between two stations adds its transit to every exit without changing the time between exits', () => {
    const plant = makeLinePlant(
      [
        makeFixedSource({ intervalSec: 60, queueCapacity: 10 }),
        makeFixedStation({ id: 'm1', cycleSec: 50 }),
        makeConveyor(),
        makeFixedStation({ id: 'm2', cycleSec: 40 }),
        makeSink(),
      ],
      makeScenario({ durationSec: 500 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(exitTimesSec(result.log, ['snk1'])).toEqual([
      180, 240, 300, 360, 420, 480,
    ]);
    expect(result.indicators.leadTimeAverageSec).toBe(120);
  });

  it('UC-SIM-002: the final state shows the belt and the parts on it', () => {
    const plant = makeLinePlant(
      stopAndRestartElements,
      makeScenario({ durationSec: 100 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(result.finalState.conveyors).toEqual([
      {
        elementId: 'cv1',
        running: true,
        partRemainingSec: [2, 8, 14, 20, 26],
        nextEntryInSec: 2,
      },
    ]);
  });

  it('RN-SIM-018: a conveyor fed by two sources takes the first connected source on a tie and routes by shortest queue at its end', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ id: 'src1', intervalSec: 20, queueCapacity: 10 }),
        makeFixedSource({ id: 'src2', intervalSec: 20, queueCapacity: 10 }),
        makeConveyor({
          routing: { rule: 'shortestQueue' },
        }),
        makeFixedStation({ id: 'mA', cycleSec: 100 }),
        makeFixedStation({ id: 'mB', cycleSec: 100 }),
        makeSink(),
      ],
      [
        ['src1', 'cv1'],
        ['src2', 'cv1'],
        ['cv1', 'mA'],
        ['cv1', 'mB'],
        ['mA', 'snk1'],
        ['mB', 'snk1'],
      ],
      makeScenario({ durationSec: 60 }),
    );

    const result = requireCompleted(
      simulateReplication(compilePlant(plant, 'base', logged), 0, logged),
    );

    expect(selectLogEvents(result.log, 'move')).toEqual([
      { tSec: 20, type: 'move', partId: 1, fromId: 'src1', toId: 'cv1' },
      { tSec: 26, type: 'move', partId: 2, fromId: 'src2', toId: 'cv1' },
      { tSec: 40, type: 'move', partId: 3, fromId: 'src1', toId: 'cv1' },
      { tSec: 46, type: 'move', partId: 4, fromId: 'src2', toId: 'cv1' },
      { tSec: 50, type: 'move', partId: 1, fromId: 'cv1', toId: 'mA' },
      { tSec: 56, type: 'move', partId: 2, fromId: 'cv1', toId: 'mB' },
    ]);
  });

  it('RN-SIM-017: a stopped conveyor without room is part of a deadlock', () => {
    const plant = makeGraphPlant(
      [
        makeFixedSource({ intervalSec: 10, queueCapacity: 10 }),
        makeQualityStation({
          id: 'm1',
          cycleSec: 5,
          defectRate: 1,
          good: 'snk1',
          rework: 'cv1',
          scrap: 'scr1',
        }),
        makeConveyor({ params: { lengthM: 5, speedMPerMin: 10, capacity: 1 } }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'cv1'],
        ['m1', 'scr1'],
        ['cv1', 'm1'],
      ],
      makeScenario({ durationSec: 100 }),
    );

    const result = simulateReplication(
      compilePlant(plant, 'base', logged),
      0,
      logged,
    );

    expect(result).toMatchObject({
      outcome: 'deadlocked',
      deadlock: { tSec: 45, elementIds: ['m1', 'cv1'] },
    });
  });
});
