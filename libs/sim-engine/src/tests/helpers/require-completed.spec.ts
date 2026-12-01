import type { ReplicationResult } from '../../replication/replication-result.js';
import { catchError } from './catch-error.js';
import { requireCompleted } from './require-completed.js';

const deadlocked: ReplicationResult = {
  outcome: 'deadlocked',
  replication: 0,
  deadlock: { tSec: 35, elementIds: ['m1', 'rw1'] },
  log: null,
};

describe('requireCompleted', () => {
  it('refuses a deadlocked replication', () => {
    const error = catchError(() => requireCompleted(deadlocked));

    expect(error).toBeInstanceOf(Error);
  });
});
