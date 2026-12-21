import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig } from 'eslint/config';
import baseConfig, { noEnum } from '../../eslint.config.mjs';

const hooksRules = reactHooks.configs.flat.recommended.rules;
const hooksRulesAsErrors = Object.fromEntries(
  Object.keys(hooksRules).map((rule) => [rule, 'error']),
);

const noDangerousHtml = {
  selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  message: 'Render data as text: no HTML from data reaches the page.',
};

const testHelperPattern = {
  regex: '(^|/)tests/',
  message: 'Test helpers are for specs only: they stay out of the build.',
};

const componentNames = ['camelCase', 'PascalCase'];

// The app keeps the root naming rules and only adds its exceptions; the first
// option with the same selector wins, so the exceptions go first.
const namingRule = '@typescript-eslint/naming-convention';
const [, ...rootNamingOptions] = baseConfig.findLast(
  (config) => config.rules?.[namingRule],
).rules[namingRule];

export default defineConfig(
  baseConfig,
  {
    ignores: ['build', '.react-router', 'test-results', 'playwright-report'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...hooksRulesAsErrors,
      'react-refresh/only-export-components': [
        'error',
        {
          allowExportNames: [
            'clientLoader',
            'HydrateFallback',
            'ErrorBoundary',
            'Layout',
          ],
        },
      ],
      'no-restricted-syntax': ['error', noEnum, noDangerousHtml],
    },
  },
  {
    files: ['app/**/*.ts', 'app/**/*.tsx'],
    ignores: ['app/**/*.spec.ts', 'app/**/*.spec.tsx', 'app/tests/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [testHelperPattern] },
      ],
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      [namingRule]: [
        'error',
        {
          selector: 'variable',
          modifiers: ['const', 'global'],
          filter: { regex: 'Context$', match: true },
          format: ['camelCase', 'PascalCase'],
        },
        ...rootNamingOptions,
      ],
    },
  },
  {
    files: ['**/*.tsx'],
    rules: {
      [namingRule]: [
        'error',
        { selector: 'function', format: componentNames },
        { selector: 'variable', format: componentNames },
        {
          selector: 'variable',
          modifiers: ['const', 'global'],
          format: [...componentNames, 'UPPER_CASE'],
        },
        ...rootNamingOptions,
      ],
    },
  },
  {
    files: ['app/i18n/app-config.ts'],
    rules: {
      [namingRule]: [
        'error',
        {
          selector: 'typeProperty',
          format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
        },
        ...rootNamingOptions,
      ],
    },
  },
  {
    files: ['app/root.tsx', 'app/routes.ts', 'app/routes/**'],
    rules: {
      'no-restricted-exports': 'off',
    },
  },
);
