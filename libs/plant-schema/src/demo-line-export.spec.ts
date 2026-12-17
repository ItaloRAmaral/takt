import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };

describe('demo plant export', () => {
  it('exports the demo plant through its package path', () => {
    const id = demoLine.id;

    expect(id).toBe('demo_line');
  });
});
