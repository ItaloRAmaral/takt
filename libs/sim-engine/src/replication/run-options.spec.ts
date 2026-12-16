import { PLANT_LIMITS } from '@takt/plant-schema';
import { DEFAULT_SIMULATION_LIMITS } from './run-options.js';

describe('default simulation limits', () => {
  it('UC-SIM-002: the default element limit equals the plant schema limit', () => {
    const { elementCount } = DEFAULT_SIMULATION_LIMITS;

    expect(elementCount).toBe(PLANT_LIMITS.elementCount);
  });

  it('UC-SIM-002: the default duration limit equals the plant schema limit', () => {
    const { durationSec } = DEFAULT_SIMULATION_LIMITS;

    expect(durationSec).toBe(PLANT_LIMITS.durationH * 3600);
  });
});
