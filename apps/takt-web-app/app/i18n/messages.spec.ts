import {
  messageKeys,
  pluralsWithoutZeroCase,
} from '../tests/helpers/message-audit.js';
import { MESSAGES } from './messages.js';

describe('messages', () => {
  it('both languages have the same message keys', () => {
    const portugueseKeys = messageKeys(MESSAGES['pt-BR']);

    const englishKeys = messageKeys(MESSAGES.en);

    expect(englishKeys).toEqual(portugueseKeys);
  });

  it.each([{ locale: 'pt-BR' }, { locale: 'en' }] as const)(
    'every plural message has a =0 case in $locale',
    ({ locale }) => {
      const missing = pluralsWithoutZeroCase(MESSAGES[locale]);

      expect(missing).toEqual([]);
    },
  );
});
