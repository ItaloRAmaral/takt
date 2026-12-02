import { catchError } from '../tests/helpers/catch-error.js';
import {
  isSimulationError,
  SimulationError,
  type AnySimulationError,
  type SimulationErrorDetails,
} from './simulation-error.js';

describe('SimulationError', () => {
  it('a simulation error carries its code', () => {
    const error = new SimulationError(
      'INVALID_PLANT',
      { issues: [] },
      'plant cannot run',
    );

    expect(error.code).toBe('INVALID_PLANT');
  });

  it('a simulation error carries details for its code', () => {
    const error = new SimulationError(
      'SIMULATION_LIMIT_EXCEEDED',
      { limit: 'eventCount', replication: 0 },
      'too many events',
    );

    expect(error).toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 0 },
    });
  });

  it('a simulation error is named SimulationError in logs and stack traces', () => {
    const error = new SimulationError(
      'INVALID_PLANT',
      { issues: [] },
      'plant cannot run',
    );

    expect(error.name).toBe('SimulationError');
  });

  it('toMatchObject checks the code of a simulation error', () => {
    const error = catchError(() => {
      throw new SimulationError(
        'INVALID_PLANT',
        { issues: [] },
        'plant cannot run',
      );
    });

    expect(error).toMatchObject({ code: 'INVALID_PLANT' });
  });

  it('toMatchObject fails on a different code', () => {
    const error = new SimulationError(
      'INVALID_PLANT',
      { issues: [] },
      'plant cannot run',
    );

    const failure = catchError(() => {
      expect(error).toMatchObject({ code: 'SIMULATION_LIMIT_EXCEEDED' });
    });

    expect(failure).toBeInstanceOf(Error);
  });

  it('rejects.toMatchObject checks the code of a rejected simulation error', async () => {
    const promise = Promise.reject(
      new SimulationError(
        'SIMULATION_LIMIT_EXCEEDED',
        { limit: 'eventCount', replication: 0 },
        'too many events',
      ),
    );

    await expect(promise).rejects.toMatchObject({
      code: 'SIMULATION_LIMIT_EXCEEDED',
    });
  });

  it.each([
    {
      code: 'SIMULATION_LIMIT_EXCEEDED',
      details: { limit: 'eventCount', replication: 3 },
    },
    { code: 'INVALID_PLANT', details: { issues: [] } },
    {
      code: 'PLANT_DEADLOCK',
      details: {
        deadlockedCount: 1,
        replicationCount: 5,
        first: { replication: 0, tSec: 35, elementIds: ['m1', 'rw1'] },
      },
    },
  ] as const)('isSimulationError accepts $code', ({ code, details }) => {
    const error = new SimulationError(code, details, 'expected error');

    const accepted = isSimulationError(error);

    expect(accepted).toBe(true);
  });

  it('isSimulationError refuses a plain Error', () => {
    const error = new Error('unexpected');

    const accepted = isSimulationError(error);

    expect(accepted).toBe(false);
  });

  it.each([
    { value: { code: 'INVALID_PLANT' } },
    { value: null },
    { value: 'x' },
  ])('isSimulationError refuses $value', ({ value }) => {
    const accepted = isSimulationError(value);

    expect(accepted).toBe(false);
  });

  it('a check on the code narrows the details of any simulation error', () => {
    const narrowed =
      expectTypeOf<
        Extract<
          AnySimulationError,
          { readonly code: 'PLANT_DEADLOCK' }
        >['details']
      >();

    narrowed.toEqualTypeOf<SimulationErrorDetails['PLANT_DEADLOCK']>();
  });
});
