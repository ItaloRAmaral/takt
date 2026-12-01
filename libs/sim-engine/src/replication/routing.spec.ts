import { chooseShortestQueue, pickShare } from './routing.js';

describe('routing', () => {
  it.each([
    { uniform: 0.0001, position: 0 },
    { uniform: 0.6999, position: 0 },
    { uniform: 0.7, position: 1 },
    { uniform: 0.9999, position: 1 },
  ])(
    'RN-SIM-005: with shares of 70 and 30, a uniform of $uniform picks the share at $position',
    ({ uniform, position }) => {
      const picked = pickShare([70, 100], uniform);

      expect(picked).toBe(position);
    },
  );

  it.each([
    { held: [[], [1]], withRoom: [0, 1], chosen: 0 },
    { held: [[1], []], withRoom: [0, 1], chosen: 1 },
    { held: [[], []], withRoom: [0, 1], chosen: 0 },
    { held: [[], [1, 2]], withRoom: [1], chosen: 1 },
    { held: [[1], [2]], withRoom: [], chosen: -1 },
  ])(
    'RN-SIM-019: destinations holding $held with room at $withRoom give $chosen',
    ({ held, withRoom, chosen }) => {
      const destination = chooseShortestQueue([0, 1], held, (index) =>
        withRoom.includes(index),
      );

      expect(destination).toBe(chosen);
    },
  );

  it('RN-SIM-019: shortest queue breaks ties by the order of the destinations', () => {
    const destination = chooseShortestQueue([1, 0], [[], []], () => true);

    expect(destination).toBe(1);
  });
});
