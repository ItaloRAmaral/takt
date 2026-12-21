const PLURAL_ARGUMENT = /,\s*plural\s*,/;

const ZERO_CASE = /=0\s*\{/;

/**
 * Lists the keys of nested ICU messages as dotted paths, sorted.
 *
 * @param messages - The messages of one language.
 * @returns The path of every message, such as `run.button`.
 */
export function messageKeys(messages: object): string[] {
  return messageEntries(messages)
    .map(([key]) => key)
    .toSorted();
}

/**
 * Finds the plural messages without a `=0` case, which Portuguese needs
 * because its CLDR rules treat 0 as singular. It reads the text, not the ICU
 * syntax tree: a message with two plurals passes when either has the case.
 *
 * @param messages - The messages of one language.
 * @returns The path of every plural message that lacks the case.
 */
export function pluralsWithoutZeroCase(messages: object): string[] {
  return messageEntries(messages)
    .filter(([, text]) => PLURAL_ARGUMENT.test(text) && !ZERO_CASE.test(text))
    .map(([key]) => key);
}

function messageEntries(messages: object): (readonly [string, string])[] {
  return Object.entries(messages).flatMap(([key, value]: [string, unknown]) =>
    typeof value === 'string'
      ? [[key, value] as const]
      : messageEntries(value as object).map(
          ([path, text]) => [`${key}.${path}`, text] as const,
        ),
  );
}
