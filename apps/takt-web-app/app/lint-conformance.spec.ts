import path from 'node:path';
import { ESLint, type Linter } from 'eslint';
import tseslint from 'typescript-eslint';

const workspaceRoot = path.resolve(import.meta.dirname, '../../..');
const withoutTypeInformation = tseslint.configs.disableTypeChecked;
const namingRule = '@typescript-eslint/naming-convention';
const eslint = new ESLint({
  cwd: workspaceRoot,
  overrideConfig: withoutTypeInformation,
});

async function lintAppFile(
  name: string,
  code: string,
): Promise<Linter.LintMessage[]> {
  const results = await eslint.lintText(code, {
    filePath: path.join(workspaceRoot, 'apps/takt-web-app/app', name),
  });

  return results.flatMap((result) => result.messages);
}

async function lintAppFileWithNamingRule(
  name: string,
  code: string,
): Promise<Linter.LintMessage[]> {
  const filePath = path.join(workspaceRoot, 'apps/takt-web-app/app', name);
  const fileConfig = (await new ESLint({
    cwd: workspaceRoot,
  }).calculateConfigForFile(filePath)) as Linter.Config;

  const namingEslint = new ESLint({
    cwd: workspaceRoot,
    overrideConfig: [
      withoutTypeInformation,
      {
        rules: {
          [namingRule]: fileConfig.rules?.[namingRule],
        },
      },
    ],
  });

  const results = await namingEslint.lintText(code, { filePath });

  return results.flatMap((result) => result.messages);
}

describe('web app lint rules', { timeout: 30_000 }, () => {
  it('accepts a component in PascalCase', async () => {
    const code = `export function RunPanel() {\n  return null;\n}\n`;

    const messages = await lintAppFileWithNamingRule(
      'results/run-panel.tsx',
      code,
    );

    expect(messages).toEqual([]);
  });

  it('accepts a React context in PascalCase', async () => {
    const code = `export const AppStoreContext = createContext(null);\n`;

    const messages = await lintAppFileWithNamingRule(
      'store/app-store-context.ts',
      code,
    );

    expect(messages).toEqual([]);
  });

  it('accepts a camelCase constant that ends in Context', async () => {
    const code = `export const requestContext = 1;\n`;

    const messages = await lintAppFileWithNamingRule('store/request.ts', code);

    expect(messages).toEqual([]);
  });

  it('rejects a PascalCase constant that is not a context', async () => {
    const code = `export const AppStore = createStore();\n`;

    const messages = await lintAppFileWithNamingRule(
      'store/app-store.ts',
      code,
    );

    expect(messages).toMatchObject([{ ruleId: namingRule, line: 1 }]);
  });

  it.each([
    { name: 'routes/home.tsx' },
    { name: 'root.tsx' },
    { name: 'routes.ts' },
  ])('accepts a default export in the route module $name', async ({ name }) => {
    const code = `export default function value() {\n  return null;\n}\n`;

    const messages = await lintAppFile(name, code);

    expect(messages).toEqual([]);
  });

  it('rejects a default export outside the route modules', async () => {
    const code = `export default function value() {\n  return null;\n}\n`;

    const messages = await lintAppFile('results/value.tsx', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-exports', line: 1 }),
    );
  });

  it('rejects a hook called conditionally', async () => {
    const code = `import { useState } from 'react';\n\nexport function Panel({ open }: { open: boolean }) {\n  if (open) {\n    useState(0);\n  }\n\n  return null;\n}\n`;

    const messages = await lintAppFile('results/panel.tsx', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'react-hooks/rules-of-hooks' }),
    );
  });

  it('rejects exporting a value next to a component', async () => {
    const code = `export const value = 1;\n\nexport function Panel() {\n  return null;\n}\n`;

    const messages = await lintAppFile('results/panel.tsx', code);

    expect(messages).toContainEqual(
      expect.objectContaining({
        ruleId: 'react-refresh/only-export-components',
      }),
    );
  });

  it('rejects dangerouslySetInnerHTML in the web app', async () => {
    const code = `export function Panel({ html }: { html: string }) {\n  return <div dangerouslySetInnerHTML={{ __html: html }} />;\n}\n`;

    const messages = await lintAppFile('results/panel.tsx', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-syntax', line: 2 }),
    );
  });

  it('rejects importing a test helper outside a spec', async () => {
    const code = `import { catchError } from '../tests/helpers/catch-error.js';\n\nexport const value = catchError;\n`;

    const messages = await lintAppFile('plant/value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({
        ruleId: '@typescript-eslint/no-restricted-imports',
        line: 1,
      }),
    );
  });

  it('allows a spec to import a test helper', async () => {
    const code = `import { catchError } from '../tests/helpers/catch-error.js';\n\nexport const value = catchError;\n`;

    const messages = await lintAppFile('plant/value.spec.ts', code);

    expect(messages).not.toContainEqual(
      expect.objectContaining({
        ruleId: '@typescript-eslint/no-restricted-imports',
      }),
    );
  });

  it('accepts the use-intl AppConfig augmentation', async () => {
    const code = `declare module 'use-intl' {\n  interface AppConfig {\n    Locale: string;\n    Messages: object;\n  }\n}\n`;

    const messages = await lintAppFileWithNamingRule(
      'i18n/app-config.ts',
      code,
    );

    expect(messages).toEqual([]);
  });

  it('accepts the browser globals in the web app', async () => {
    const code = `export const languages = navigator.languages;\n`;

    const messages = await lintAppFile('i18n/languages.ts', code);

    expect(messages).toEqual([]);
  });
});
