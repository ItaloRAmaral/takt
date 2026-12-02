import { catchError } from '../tests/helpers/catch-error.js';
import { tQuantile975 } from './t-quantile.js';

describe('tQuantile975', () => {
  it('the 0.975 quantile of t with 1 and 2 degrees of freedom matches the closed forms', () => {
    const quantiles = [tQuantile975(1), tQuantile975(2)];

    expect(quantiles).toEqual([12.706204736174705, 4.302652729749464]);
  });

  it.each([
    { degreesOfFreedom: 4, nist: 2.776 },
    { degreesOfFreedom: 9, nist: 2.262 },
    { degreesOfFreedom: 19, nist: 2.093 },
    { degreesOfFreedom: 29, nist: 2.045 },
    { degreesOfFreedom: 49, nist: 2.01 },
    { degreesOfFreedom: 99, nist: 1.984 },
  ])(
    'matches the NIST table at ν = $degreesOfFreedom',
    ({ degreesOfFreedom, nist }) => {
      const quantile = tQuantile975(degreesOfFreedom);

      expect(quantile).toBeCloseTo(nist, 3);
    },
  );

  it.each([
    { degreesOfFreedom: 0 },
    { degreesOfFreedom: 100 },
    { degreesOfFreedom: 1.5 },
  ])('rejects ν = $degreesOfFreedom', ({ degreesOfFreedom }) => {
    const error = catchError(() => tQuantile975(degreesOfFreedom));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
  });
});
