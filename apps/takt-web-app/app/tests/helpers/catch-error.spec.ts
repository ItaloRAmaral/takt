import { catchError } from './catch-error.js';

describe('catchError', () => {
  it('returns what the function throws', () => {
    const thrown = new Error('expected failure');

    const error = catchError(() => {
      throw thrown;
    });

    expect(error).toBe(thrown);
  });

  it('throws when the function does not throw', () => {
    const failure = catchError(() => catchError(() => 'no error'));

    expect(failure).toBeInstanceOf(Error);
  });
});
