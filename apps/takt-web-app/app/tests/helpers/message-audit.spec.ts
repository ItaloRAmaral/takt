import { messageKeys, pluralsWithoutZeroCase } from './message-audit.js';

describe('message audit', () => {
  it('lists nested message keys with their path', () => {
    const messages = { title: 'Takt', run: { button: 'Rodar' } };

    const keys = messageKeys(messages);

    expect(keys).toEqual(['run.button', 'title']);
  });

  it('finds a plural message without a =0 case', () => {
    const messages = {
      parts: { count: '{count, plural, one {# peça} other {# peças}}' },
    };

    const missing = pluralsWithoutZeroCase(messages);

    expect(missing).toEqual(['parts.count']);
  });

  it('finds a plural message written without spaces', () => {
    const messages = {
      parts: { count: '{count,plural,one{# peça}other{# peças}}' },
    };

    const missing = pluralsWithoutZeroCase(messages);

    expect(missing).toEqual(['parts.count']);
  });

  it('accepts a plural message with a =0 case written without spaces', () => {
    const messages = {
      parts: {
        count: '{count,plural,=0{nenhuma peça}one{# peça}other{# peças}}',
      },
    };

    const missing = pluralsWithoutZeroCase(messages);

    expect(missing).toEqual([]);
  });

  it('accepts a plural message with a =0 case', () => {
    const messages = {
      parts: {
        count:
          '{count, plural, =0 {nenhuma peça} one {# peça} other {# peças}}',
      },
    };

    const missing = pluralsWithoutZeroCase(messages);

    expect(missing).toEqual([]);
  });
});
