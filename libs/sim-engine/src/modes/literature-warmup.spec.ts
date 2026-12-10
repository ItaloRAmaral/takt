import { makeMm1Plant } from '../tests/helpers/mm1-plant.js';
import { testLimits } from '../tests/helpers/make-plant.js';
import { run } from './run.js';
import { suggestWarmup } from './suggest-warmup.js';

describe(
  'warm-up suggestion against the literature',
  { timeout: 30_000 },
  () => {
    it('UC-SIM-003: M/M/1 with ρ = 0.8 gets a valid cut for each indicator', () => {
      const suggestion = suggestWarmup(makeMm1Plant(), 'base', {
        limits: testLimits,
      });

      expect(suggestion.cuts).toMatchObject({
        throughput: { status: 'valid' },
        wip: { status: 'valid' },
        leadTime: { status: 'valid' },
      });
      expect(suggestion.warmupMin).not.toBeNull();
    });

    it('UC-SIM-003: M/M/1 with ρ = 0.8 run with the suggested warm-up holds 4 parts', () => {
      const { warmupMin } = suggestWarmup(makeMm1Plant(), 'base', {
        limits: testLimits,
      });
      const plant = makeMm1Plant({ warmupMin });

      const result = run(plant, 'base', {
        limits: testLimits,
        recordLog: false,
      });

      expect(result.indicators.wipAverage.mean).toBeGreaterThan(3.4);
      expect(result.indicators.wipAverage.mean).toBeLessThan(4.6);
    });
  },
);
