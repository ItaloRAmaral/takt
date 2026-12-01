import { computeOee, findBottleneck } from './oee.js';

describe('computeOee', () => {
  it('RN-SIM-020: 60 s of repair in 400 s, 2 good parts of ideal 80 s give 0.85 × 160/340 × 1 = 0.4', () => {
    const oee = computeOee({
      durationSec: 400,
      downSec: 60,
      finishCount: 2,
      defectCount: 0,
      idealCycleSec: 80,
    });

    expect(oee.availability).toBeCloseTo(0.85, 12);
    expect(oee.performance).toBeCloseTo(160 / 340, 12);
    expect(oee.quality).toBe(1);
    expect(oee.oee).toBeCloseTo(0.4, 12);
  });

  it('RN-SIM-020: without any finished part, quality is null and OEE is 0', () => {
    const oee = computeOee({
      durationSec: 400,
      downSec: 0,
      finishCount: 0,
      defectCount: 0,
      idealCycleSec: 50,
    });

    expect(oee).toEqual({
      availability: 1,
      performance: 0,
      quality: null,
      oee: 0,
    });
  });

  it('RN-SIM-020: without time available, performance is null and OEE is 0', () => {
    const oee = computeOee({
      durationSec: 400,
      downSec: 400,
      finishCount: 0,
      defectCount: 0,
      idealCycleSec: 50,
    });

    expect(oee).toEqual({
      availability: 0,
      performance: null,
      quality: null,
      oee: 0,
    });
  });

  it('RN-SIM-020: performance has no ceiling at 1', () => {
    const oee = computeOee({
      durationSec: 400,
      downSec: 0,
      finishCount: 10,
      defectCount: 0,
      idealCycleSec: 50,
    });

    expect(oee.performance).toBe(1.25);
  });

  it('RN-SIM-020: quality is the share of finished parts without a defect', () => {
    const oee = computeOee({
      durationSec: 400,
      downSec: 0,
      finishCount: 4,
      defectCount: 1,
      idealCycleSec: 50,
    });

    expect(oee.quality).toBe(0.75);
    expect(oee.oee).toBe(0.375);
  });
});

describe('findBottleneck', () => {
  it.each([
    {
      case: 'the highest active time',
      stations: [
        { elementId: 'm1', activeSec: 900 },
        { elementId: 'm2', activeSec: 950 },
      ],
      expected: 'm2',
    },
    {
      case: 'the first in the plant on a tie',
      stations: [
        { elementId: 'm1', activeSec: 750 },
        { elementId: 'm2', activeSec: 750 },
      ],
      expected: 'm1',
    },
    { case: 'none without stations', stations: [], expected: null },
  ])('RN-SIM-020: gives $case', ({ stations, expected }) => {
    const bottleneckId = findBottleneck(stations);

    expect(bottleneckId).toBe(expected);
  });
});
