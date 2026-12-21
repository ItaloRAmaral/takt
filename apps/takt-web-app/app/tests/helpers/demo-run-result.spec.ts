import { DEMO_RUN_RESULT } from './demo-run-result.js';

describe('demo run result', () => {
  it('is the run of the base scenario of the demo plant', () => {
    const result = DEMO_RUN_RESULT;

    expect(result).toMatchObject({ scenarioId: 'base', replicationCount: 30 });
  });
});
