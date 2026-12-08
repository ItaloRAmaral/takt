import { findStreamStart } from '../rng/mrg32k3a.js';
import { findStreamIndex } from '../rng/stream-index.js';
import { catchError } from '../tests/helpers/catch-error.js';
import {
  makeBuffer,
  makeConveyor,
  makeFailingStation,
  makeGraphPlant,
  makeLinePlant,
  makePlant,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
  testLimits,
} from '../tests/helpers/make-plant.js';
import { withUncheckedOverride } from '../tests/helpers/unchecked-plant.js';
import { compilePlant } from './compile-plant.js';

const options = { limits: testLimits, recordLog: false };

describe('compilePlant', () => {
  it('UC-SIM-002: compiles each element with its parameters, its connections and its stream', () => {
    const plant = makePlant();

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled).toEqual({
      startSec: 0,
      endSec: 28_800,
      durationSec: 28_800,
      warmupSec: 0,
      elements: [
        {
          kind: 'source',
          id: 'src1',
          index: 0,
          interarrival: { kind: 'exponential', meanSec: 60 },
          queueCapacity: 20,
          streamStart: findStreamStart(
            findStreamIndex(42, 'src1:interarrival'),
          ),
          routing: { rule: 'single', toIndex: 1 },
        },
        {
          kind: 'station',
          id: 'm1',
          index: 1,
          cycle: { kind: 'fixed', valueSec: 50 },
          streamStart: findStreamStart(findStreamIndex(42, 'm1:cycle')),
          idealCycleSec: 50,
          defectRate: 0,
          defectStreamStart: findStreamStart(findStreamIndex(42, 'm1:defect')),
          failure: null,
          inputIndices: [0],
          routing: { rule: 'single', toIndex: 2 },
        },
        { kind: 'sink', id: 'snk1', index: 2, inputIndices: [1] },
      ],
      reworkLimit: 2,
    });
  });

  it('UC-SIM-002: compiles the plant with the scenario overrides applied', () => {
    const plant = makePlant({
      scenarios: [
        makeScenario({
          overrides: [
            {
              elementId: 'm1',
              param: 'cycle',
              value: { dist: 'fixed', valueSec: 46 },
            },
          ],
        }),
      ],
    });

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toMatchObject({
      cycle: { kind: 'fixed', valueSec: 46 },
    });
  });

  it('UC-SIM-002: compiles the duration in whole seconds', () => {
    const plant = makePlant({ scenarios: [makeScenario({ durationH: 1.1 })] });

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.durationSec).toBe(3960);
  });

  it('UC-SIM-002: points an EMPTY_TRUNCATION at the override of its own element and parameter', () => {
    const plant = makeLinePlant(
      [makeSource(), makeStation(), makeStation({ id: 'm2' }), makeSink()],
      makeScenario({
        overrides: [
          {
            elementId: 'm2',
            param: 'cycle',
            value: { dist: 'fixed', valueSec: 40 },
          },
          { elementId: 'm1', param: 'idealCycleSec', value: 45 },
          {
            elementId: 'm1',
            param: 'cycle',
            value: {
              dist: 'truncatedNormal',
              meanSec: 0,
              standardDeviationSec: 1,
              minSec: 40,
              maxSec: 41,
            },
          },
        ],
      }),
    );

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'm1',
            path: ['scenarios', 0, 'overrides', 2, 'value'],
            code: 'EMPTY_TRUNCATION',
          },
        ],
      },
    });
  });

  it('UC-SIM-002: compiles the scenario it is asked for', () => {
    const plant = makePlant({
      scenarios: [
        makeScenario({ durationSec: 300 }),
        makeScenario({
          id: 'longer',
          name: 'Mais longo',
          durationSec: 600,
          seed: 7,
        }),
      ],
    });

    const compiled = compilePlant(plant, 'longer', options);

    expect(compiled.durationSec).toBe(600);
    expect(compiled.elements[1]).toMatchObject({
      streamStart: findStreamStart(findStreamIndex(7, 'm1:cycle')),
    });
  });

  it('compiles a truncated normal that holds probability', () => {
    const plant = makeLinePlant([
      makeSource(),
      makeStation({
        params: {
          cycle: {
            dist: 'truncatedNormal',
            meanSec: 30,
            standardDeviationSec: 5,
            minSec: 0,
            maxSec: null,
          },
          idealCycleSec: 30,
          defectRate: 0,
          failure: null,
        },
      }),
      makeSink(),
    ]);

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toMatchObject({
      cycle: {
        kind: 'truncatedNormal',
        meanSec: 30,
        standardDeviationSec: 5,
        minSec: 0,
        maxSec: Infinity,
      },
    });
  });

  it('compiles a buffer with its capacity', () => {
    const plant = makeLinePlant([
      makeSource(),
      makeStation(),
      makeBuffer({ params: { capacity: 3 } }),
      makeStation({ id: 'm2' }),
      makeSink(),
    ]);

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[2]).toEqual({
      kind: 'buffer',
      id: 'b1',
      index: 2,
      capacity: 3,
      inputIndices: [1],
      routing: { rule: 'single', toIndex: 3 },
    });
  });

  it('UC-SIM-002: compiles a byQuality rule with a rework exit into destination indices', () => {
    const plant = makeGraphPlant(
      [
        makeSource(),
        makeStation({
          params: { ...makeStation().params, defectRate: 0.1 },
          routing: {
            rule: 'byQuality',
            good: 'snk1',
            rework: 'm2',
            scrap: 'scr1',
          },
        }),
        makeStation({ id: 'm2' }),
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
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toMatchObject({
      routing: {
        rule: 'byQuality',
        goodIndex: 3,
        reworkIndex: 2,
        scrapIndex: 4,
      },
    });
  });

  it('UC-SIM-002: compiles a byQuality rule without a rework exit into a rework index of -1', () => {
    const plant = makeGraphPlant(
      [
        makeSource(),
        makeStation({
          params: { ...makeStation().params, defectRate: 0.1 },
          routing: {
            rule: 'byQuality',
            good: 'snk1',
            rework: null,
            scrap: 'scr1',
          },
        }),
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'scr1'],
      ],
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toMatchObject({
      routing: {
        rule: 'byQuality',
        goodIndex: 2,
        reworkIndex: -1,
        scrapIndex: 3,
      },
    });
  });

  it('UC-SIM-002: compiles a byPercentage rule into destinations and running shares in the order of the rule', () => {
    const plant = makeGraphPlant(
      [
        makeSource({
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'snkB', sharePct: 70 },
              { to: 'snkA', sharePct: 30 },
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
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[0]).toMatchObject({
      routing: {
        rule: 'byPercentage',
        toIndices: [2, 1],
        cumulativePct: [70, 100],
      },
    });
  });

  it('UC-SIM-002: compiles a shortestQueue rule into destinations in connection order', () => {
    const plant = makeGraphPlant(
      [
        makeSource({ routing: { rule: 'shortestQueue' } }),
        makeStation({ id: 'mA' }),
        makeStation({ id: 'mB' }),
        makeSink(),
      ],
      [
        ['src1', 'mB'],
        ['src1', 'mA'],
        ['mA', 'snk1'],
        ['mB', 'snk1'],
      ],
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[0]).toMatchObject({
      routing: { rule: 'shortestQueue', toIndices: [2, 1] },
    });
  });

  it('UC-SIM-002: compiles a conveyor into transit and spacing in seconds', () => {
    const plant = makeLinePlant([makeSource(), makeConveyor(), makeSink()]);

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toEqual({
      kind: 'conveyor',
      id: 'cv1',
      index: 1,
      transitSec: 30,
      spacingSec: 6,
      capacity: 5,
      inputIndices: [0],
      routing: { rule: 'single', toIndex: 2 },
    });
  });

  it('UC-SIM-002: compiles failures, defects and scraps', () => {
    const station = makeFailingStation({
      cycleSec: 40,
      timeToFailureSec: 600,
      repairSec: 60,
    });
    const plant = makeGraphPlant(
      [
        makeSource(),
        {
          ...station,
          params: { ...station.params, defectRate: 0.25 },
          routing: {
            rule: 'byQuality',
            good: 'snk1',
            rework: null,
            scrap: 'scr1',
          },
        },
        makeSink(),
        makeScrap(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'snk1'],
        ['m1', 'scr1'],
      ],
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toMatchObject({
      idealCycleSec: 40,
      defectRate: 0.25,
      failure: {
        timeToFailure: { kind: 'fixed', valueSec: 600 },
        repairTime: { kind: 'fixed', valueSec: 60 },
      },
    });
    expect(compiled.elements[3]).toEqual({
      kind: 'scrap',
      id: 'scr1',
      index: 3,
      inputIndices: [1],
    });
  });

  it('RN-SIM-010: assigns failure, repair, defect and routing streams by key', () => {
    const plant = makeGraphPlant(
      [
        makeSource(),
        makeFailingStation({
          cycleSec: 40,
          timeToFailureSec: 600,
          repairSec: 60,
        }),
        makeBuffer({
          routing: {
            rule: 'byPercentage',
            shares: [
              { to: 'm2', sharePct: 50 },
              { to: 'm3', sharePct: 50 },
            ],
          },
        }),
        makeStation({ id: 'm2' }),
        makeStation({ id: 'm3' }),
        makeSink(),
      ],
      [
        ['src1', 'm1'],
        ['m1', 'b1'],
        ['b1', 'm2'],
        ['b1', 'm3'],
        ['m2', 'snk1'],
        ['m3', 'snk1'],
      ],
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[1]).toMatchObject({
      defectStreamStart: findStreamStart(findStreamIndex(42, 'm1:defect')),
      failure: {
        failureStreamStart: findStreamStart(findStreamIndex(42, 'm1:failure')),
        repairStreamStart: findStreamStart(findStreamIndex(42, 'm1:repair')),
      },
    });
    expect(compiled.elements[2]).toMatchObject({
      routing: {
        streamStart: findStreamStart(findStreamIndex(42, 'b1:routing')),
      },
    });
  });

  it('RN-SIM-006: compiles the rework limit of the scenario', () => {
    const plant = makePlant({
      scenarios: [
        makeScenario({ overrides: [{ param: 'reworkLimit', value: 5 }] }),
      ],
    });

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.reworkLimit).toBe(5);
  });

  it('UC-SIM-002: refuses failure times with no probability with EMPTY_TRUNCATION at the element or at the override', () => {
    const emptyTruncation = {
      dist: 'truncatedNormal',
      meanSec: 0,
      standardDeviationSec: 1,
      minSec: 40,
      maxSec: 41,
    } as const;
    const plant = makeLinePlant(
      [
        makeSource(),
        makeStation({
          params: {
            ...makeStation().params,
            failure: {
              timeToFailure: emptyTruncation,
              repairTime: { dist: 'fixed', valueSec: 60 },
            },
          },
        }),
        makeStation({ id: 'm2' }),
        makeSink(),
      ],
      makeScenario({
        overrides: [
          {
            elementId: 'm2',
            param: 'failure',
            value: {
              timeToFailure: { dist: 'fixed', valueSec: 600 },
              repairTime: emptyTruncation,
            },
          },
        ],
      }),
    );

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'm1',
            path: ['elements', 1, 'params', 'failure', 'timeToFailure'],
            code: 'EMPTY_TRUNCATION',
          },
          {
            elementId: 'm2',
            path: ['scenarios', 0, 'overrides', 0, 'value', 'repairTime'],
            code: 'EMPTY_TRUNCATION',
          },
        ],
      },
    });
  });

  it('compiles inputs in connection order', () => {
    const plant = makePlant({
      elements: [
        makeSource(),
        makeSource({ id: 'src2', pos: [0, 2] }),
        makeStation(),
        makeSink(),
      ],
      connections: [
        { id: 'c1', from: 'src2', to: 'm1', kind: 'direct' },
        { id: 'c2', from: 'src1', to: 'm1', kind: 'direct' },
        { id: 'c3', from: 'm1', to: 'snk1', kind: 'direct' },
      ],
    });

    const compiled = compilePlant(plant, 'base', options);

    expect(compiled.elements[2]).toMatchObject({ inputIndices: [1, 0] });
  });

  it('RN-SIM-010: the stream of a key does not depend on the other elements', () => {
    const alone = compilePlant(makePlant(), 'base', options);
    const plant = makeLinePlant([
      makeSource(),
      makeStation(),
      makeStation({ id: 'm2' }),
      makeSink(),
    ]);

    const withAnother = compilePlant(plant, 'base', options);

    expect(withAnother.elements[1]).toEqual(alone.elements[1]);
  });

  it('UC-SIM-002: refuses a plant whose truncated normals have no probability with INVALID_PLANT and one EMPTY_TRUNCATION each, at the element or at the override', () => {
    const plant = makePlant({
      elements: [
        makeSource({
          params: {
            interarrival: {
              dist: 'truncatedNormal',
              meanSec: 0,
              standardDeviationSec: 1,
              minSec: 40,
              maxSec: null,
            },
            queueCapacity: 20,
          },
        }),
        makeStation(),
        makeSink(),
      ],
      scenarios: [
        makeScenario({
          overrides: [
            {
              elementId: 'm1',
              param: 'cycle',
              value: {
                dist: 'truncatedNormal',
                meanSec: 0,
                standardDeviationSec: 1,
                minSec: 40,
                maxSec: 41,
              },
            },
          ],
        }),
      ],
    });

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          {
            elementId: 'src1',
            path: ['elements', 0, 'params', 'interarrival'],
            code: 'EMPTY_TRUNCATION',
          },
          {
            elementId: 'm1',
            path: ['scenarios', 0, 'overrides', 0, 'value'],
            code: 'EMPTY_TRUNCATION',
          },
        ],
      },
    });
  });

  it('UC-SIM-002: stops with SIMULATION_LIMIT_EXCEEDED before starting when the plant has more elements than the limit', () => {
    const limits = { ...testLimits, elementCount: 2 };

    const error = catchError(() =>
      compilePlant(makePlant(), 'base', { limits, recordLog: false }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'elementCount', replication: null },
    });
  });

  it('UC-SIM-002: stops with SIMULATION_LIMIT_EXCEEDED before starting when the duration is longer than the limit', () => {
    const plant = makePlant({
      scenarios: [makeScenario({ durationSec: 3600 })],
    });
    const limits = { ...testLimits, durationSec: 3599 };

    const error = catchError(() =>
      compilePlant(plant, 'base', { limits, recordLog: false }),
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'durationSec', replication: null },
    });
  });

  it('UC-SIM-002: accepts a plant at exactly the element and duration limits', () => {
    const plant = makePlant({
      scenarios: [makeScenario({ durationSec: 3600 })],
    });
    const limits = { ...testLimits, elementCount: 3, durationSec: 3600 };

    const compiled = compilePlant(plant, 'base', { limits, recordLog: false });

    expect(compiled.durationSec).toBe(3600);
  });

  it('throws a defect for an unknown scenario', () => {
    const error = catchError(() => compilePlant(makePlant(), 'nope', options));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('throws a defect for an element with no output', () => {
    const plant = makePlant({
      connections: [{ id: 'c1', from: 'src1', to: 'm1', kind: 'direct' }],
    });

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('throws a defect for an element with two outputs and no routing rule', () => {
    const plant = makeGraphPlant(
      [makeSource(), makeSink({ id: 'snkA' }), makeSink({ id: 'snkB' })],
      [
        ['src1', 'snkA'],
        ['src1', 'snkB'],
      ],
    );

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('throws a defect for a connection to an unknown element', () => {
    const plant = makePlant({
      connections: [
        { id: 'c1', from: 'src1', to: 'm1', kind: 'direct' },
        { id: 'c2', from: 'm1', to: 'ghost', kind: 'direct' },
      ],
    });

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('throws a defect for a plant in the continue mode until its sub-plan', () => {
    const plant = makePlant({
      scenarios: [makeScenario({ mode: 'continue' })],
    });

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });

  it('RN-SIM-007: a steady state without a warm-up cannot run', () => {
    const plant = makePlant({
      scenarios: [makeScenario({ mode: 'steadyState', warmupMin: null })],
    });

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          { path: ['scenarios', 0, 'warmupMin'], code: 'MISSING_WARMUP' },
        ],
      },
    });
  });

  it('RN-SIM-007: a warm-up that rounds to the duration cannot run', () => {
    const plant = makePlant({
      scenarios: [
        makeScenario({
          mode: 'steadyState',
          durationSec: 3600,
          warmupMin: 59.995,
        }),
      ],
    });

    const error = catchError(() => compilePlant(plant, 'base', options));

    expect(error).toMatchObject({
      code: 'INVALID_PLANT',
      details: {
        issues: [
          { path: ['scenarios', 0, 'warmupMin'], code: 'INVALID_WARMUP' },
        ],
      },
    });
  });

  it.each([
    { warmupMin: 2.5, warmupSec: 150 },
    { warmupMin: 0.01, warmupSec: 1 },
    { warmupMin: 0.004, warmupSec: 0 },
    { warmupMin: 0, warmupSec: 0 },
  ])(
    'RN-SIM-007: a steady state compiles a warm-up of $warmupMin min into $warmupSec s',
    ({ warmupMin, warmupSec }) => {
      const plant = makePlant({
        scenarios: [makeScenario({ mode: 'steadyState', warmupMin })],
      });

      const compiled = compilePlant(plant, 'base', options);

      expect(compiled.warmupSec).toBe(warmupSec);
    },
  );

  it.each([
    { mode: 'shift', warmupMin: null },
    { mode: 'steadyState', warmupMin: 10 },
  ] as const)(
    'RN-SIM-007: a $mode compiles a start of 0 and an end at the duration',
    ({ mode, warmupMin }) => {
      const plant = makePlant({
        scenarios: [makeScenario({ mode, durationSec: 3600, warmupMin })],
      });

      const compiled = compilePlant(plant, 'base', options);

      expect(compiled).toMatchObject({ startSec: 0, endSec: 3600 });
    },
  );

  it('RN-SIM-007: a shift compiles a warm-up of 0', () => {
    const compiled = compilePlant(makePlant(), 'base', options);

    expect(compiled.warmupSec).toBe(0);
  });

  it('applying a scenario with a __proto__ key changes no prototype', () => {
    const plant = withUncheckedOverride(
      makePlant(),
      '{"elementId":"m1","param":"cycle","value":{"dist":"fixed","valueSec":5,"__proto__":{"polluted":true}}}',
    );

    const compiled = compilePlant(plant, 'base', options);

    expect(Object.prototype).not.toHaveProperty('polluted');
    expect(compiled.elements[1]).toMatchObject({
      cycle: { kind: 'fixed', valueSec: 5 },
    });
  });
});
