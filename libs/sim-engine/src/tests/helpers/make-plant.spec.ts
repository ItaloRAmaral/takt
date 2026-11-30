import { createDefaultElement, validatePlant } from '@takt/plant-schema';
import {
  makeBuffer,
  makeConveyor,
  makeDefaultLinePlant,
  makeFailingStation,
  makeFixedSource,
  makeGraphPlant,
  makeFixedStation,
  makeLinePlant,
  makePlant,
  makeQualityStation,
  makeScenario,
  makeScrap,
  makeSink,
  makeSource,
  makeStation,
} from './make-plant.js';

describe('engine test plants', () => {
  it('makePlant builds a valid plant', () => {
    const plant = makePlant();

    const validation = validatePlant(plant);

    expect(validation.valid).toBe(true);
  });

  it('makeGraphPlant builds a valid plant with the links in the given order', () => {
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
      makeScenario({ durationSec: 600 }),
    );

    const validation = validatePlant(plant);

    expect(validation).toMatchObject({
      valid: true,
      plant: {
        connections: [
          { id: 'c1', from: 'src1', to: 'mB', kind: 'direct' },
          { id: 'c2', from: 'src1', to: 'mA', kind: 'direct' },
          { id: 'c3', from: 'mA', to: 'snk1', kind: 'direct' },
          { id: 'c4', from: 'mB', to: 'snk1', kind: 'direct' },
        ],
        scenarios: [{ durationH: 600 / 3600 }],
      },
    });
  });

  it('makeFailingStation builds a station with fixed cycle, time to failure and repair', () => {
    const station = makeFailingStation({
      id: 'm2',
      cycleSec: 80,
      timeToFailureSec: 150,
      repairSec: 30,
    });

    const fields = { id: station.id, params: station.params };

    expect(fields).toEqual({
      id: 'm2',
      params: {
        cycle: { dist: 'fixed', valueSec: 80 },
        idealCycleSec: 80,
        defectRate: 0,
        failure: {
          timeToFailure: { dist: 'fixed', valueSec: 150 },
          repairTime: { dist: 'fixed', valueSec: 30 },
        },
      },
    });
  });

  it('makeFailingStation defaults to the id m1', () => {
    const station = makeFailingStation({
      cycleSec: 80,
      timeToFailureSec: 150,
      repairSec: 30,
    });

    const id = station.id;

    expect(id).toBe('m1');
  });

  it('makeQualityStation builds a station that a valid plant accepts', () => {
    const plant = makeGraphPlant(
      [
        makeSource(),
        makeQualityStation({
          id: 'm1',
          cycleSec: 10,
          defectRate: 0.25,
          good: 'snk1',
          rework: 'm2',
          scrap: 'scr1',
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

    const validation = validatePlant(plant);

    expect(validation.valid).toBe(true);
    expect(plant.elements[1]).toMatchObject({
      params: {
        cycle: { dist: 'fixed', valueSec: 10 },
        idealCycleSec: 10,
        defectRate: 0.25,
        failure: null,
      },
      routing: {
        rule: 'byQuality',
        good: 'snk1',
        rework: 'm2',
        scrap: 'scr1',
      },
    });
  });

  it('makeLinePlant builds a valid line connected in the given order', () => {
    const plant = makeLinePlant([
      makeSource(),
      makeStation(),
      makeBuffer(),
      makeStation({ id: 'm2' }),
      makeSink(),
    ]);

    const validation = validatePlant(plant);

    expect(validation).toMatchObject({
      valid: true,
      plant: {
        connections: [
          { id: 'c1', from: 'src1', to: 'm1', kind: 'direct' },
          { id: 'c2', from: 'm1', to: 'b1', kind: 'direct' },
          { id: 'c3', from: 'b1', to: 'm2', kind: 'direct' },
          { id: 'c4', from: 'm2', to: 'snk1', kind: 'direct' },
        ],
      },
    });
  });

  it.each([
    { element: makeSource(), type: 'production.source' },
    { element: makeStation(), type: 'production.station' },
    { element: makeBuffer(), type: 'production.buffer' },
    { element: makeConveyor(), type: 'production.conveyor' },
    { element: makeSink(), type: 'production.sink' },
    { element: makeScrap(), type: 'production.scrap' },
  ] as const)(
    'the test $type has the editor default parameters',
    ({ element, type }) => {
      const defaults = createDefaultElement(type, {
        id: element.id,
        zoneId: 'z1',
        pos: [0, 0],
      });

      expect(element.params).toEqual(defaults.params);
    },
  );

  it('makeScenario stores a duration given in seconds as hours', () => {
    const scenario = makeScenario({ durationSec: 300 });

    expect(scenario.durationH * 3600).toBe(300);
  });

  it('makeScenario keeps the 8 h shift without a duration', () => {
    const scenario = makeScenario();

    expect(scenario.durationH).toBe(8);
  });

  it('makeFixedSource builds a source with a fixed interval', () => {
    const source = makeFixedSource({
      id: 'src2',
      intervalSec: 10,
      queueCapacity: 0,
    });

    expect(source).toMatchObject({
      id: 'src2',
      params: {
        interarrival: { dist: 'fixed', valueSec: 10 },
        queueCapacity: 0,
      },
    });
  });

  it('makeFixedStation builds a station with a fixed cycle', () => {
    const station = makeFixedStation({ id: 'm2', cycleSec: 0 });

    expect(station).toMatchObject({
      id: 'm2',
      params: {
        cycle: { dist: 'fixed', valueSec: 0 },
        defectRate: 0,
        failure: null,
      },
    });
  });

  it('makeFixedSource and makeFixedStation default to the ids src1 and m1', () => {
    const ids = [
      makeFixedSource({ intervalSec: 10, queueCapacity: 0 }).id,
      makeFixedStation({ cycleSec: 10 }).id,
    ];

    expect(ids).toEqual(['src1', 'm1']);
  });

  it('makeDefaultLinePlant builds a valid plant', () => {
    const plant = makeDefaultLinePlant();

    const validation = validatePlant(plant);

    expect(validation.valid).toBe(true);
  });
});
