import { catchError } from '../tests/helpers/catch-error.js';
import { summarizeBottleneck } from './bottleneck-summary.js';

describe('summarizeBottleneck', () => {
  it('RN-SIM-020: the bottleneck is the highest mean active fraction, with the count per station', () => {
    const stations = [
      { elementId: 'm1', activeRatios: [0.5, 0.5, 0.5, 0.5, 0.5] },
      { elementId: 'm2', activeRatios: [0.9, 0.8, 0.9, 0.8, 0.9] },
      { elementId: 'm3', activeRatios: [0.6, 0.85, 0.6, 0.6, 0.6] },
      { elementId: 'm4', activeRatios: [0.55, 0.55, 0.55, 0.55, 0.55] },
    ];
    const leaderIds = ['m2', 'm3', 'm2', 'm2', 'm2'];

    const summary = summarizeBottleneck(stations, leaderIds);

    expect(summary).toEqual({
      elementId: 'm2',
      runnerUpId: 'm3',
      distinguishable: true,
      leaderCounts: [
        { elementId: 'm2', replicationCount: 4 },
        { elementId: 'm3', replicationCount: 1 },
      ],
    });
  });

  it('RN-SIM-020: the bottleneck is not distinguishable when the paired interval contains 0', () => {
    const stations = [
      { elementId: 'm1', activeRatios: [0.9, 0.8, 0.9, 0.8, 0.9] },
      { elementId: 'm2', activeRatios: [0.8, 0.9, 0.8, 0.9, 0.85] },
    ];
    const leaderIds = ['m1', 'm2', 'm1', 'm2', 'm1'];

    const summary = summarizeBottleneck(stations, leaderIds);

    expect(summary).toEqual({
      elementId: 'm1',
      runnerUpId: 'm2',
      distinguishable: false,
      leaderCounts: [
        { elementId: 'm1', replicationCount: 3 },
        { elementId: 'm2', replicationCount: 2 },
      ],
    });
  });

  it('RN-SIM-020: two identical stations tie to the first and are not distinguishable', () => {
    const stations = [
      { elementId: 'm1', activeRatios: [0.7, 0.6, 0.7, 0.6, 0.7] },
      { elementId: 'm2', activeRatios: [0.7, 0.6, 0.7, 0.6, 0.7] },
    ];
    const leaderIds = ['m1', 'm1', 'm1', 'm1', 'm1'];

    const summary = summarizeBottleneck(stations, leaderIds);

    expect(summary).toEqual({
      elementId: 'm1',
      runnerUpId: 'm2',
      distinguishable: false,
      leaderCounts: [{ elementId: 'm1', replicationCount: 5 }],
    });
  });

  it('RN-SIM-020: a tie for the runner-up goes to the first in the plant', () => {
    const stations = [
      { elementId: 'm1', activeRatios: [0.9, 0.9, 0.9, 0.9, 0.9] },
      { elementId: 'm2', activeRatios: [0.5, 0.6, 0.5, 0.6, 0.5] },
      { elementId: 'm3', activeRatios: [0.5, 0.6, 0.5, 0.6, 0.5] },
    ];
    const leaderIds = ['m1', 'm1', 'm1', 'm1', 'm1'];

    const summary = summarizeBottleneck(stations, leaderIds);

    expect(summary.runnerUpId).toBe('m2');
  });

  it('RN-SIM-020: a single station is distinguishable and has no runner-up', () => {
    const stations = [
      { elementId: 'm1', activeRatios: [0.4, 0.5, 0.4, 0.5, 0.4] },
    ];
    const leaderIds = ['m1', 'm1', 'm1', 'm1', 'm1'];

    const summary = summarizeBottleneck(stations, leaderIds);

    expect(summary).toEqual({
      elementId: 'm1',
      runnerUpId: null,
      distinguishable: true,
      leaderCounts: [{ elementId: 'm1', replicationCount: 5 }],
    });
  });

  it('RN-SIM-020: no station, no bottleneck', () => {
    const leaderIds = [null, null, null, null, null];

    const summary = summarizeBottleneck([], leaderIds);

    expect(summary).toEqual({
      elementId: null,
      runnerUpId: null,
      distinguishable: false,
      leaderCounts: [],
    });
  });

  it('a station without any replication is a defect', () => {
    const stations = [{ elementId: 'm1', activeRatios: [] }];

    const error = catchError(() => summarizeBottleneck(stations, []));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });
});
