import path from 'node:path';
import { ESLint, type Linter } from 'eslint';
import tseslint from 'typescript-eslint';

const workspaceRoot = path.resolve(import.meta.dirname, '../../..');
const withoutTypeInformation = tseslint.configs.disableTypeChecked;
const eslint = new ESLint({
  cwd: workspaceRoot,
  overrideConfig: withoutTypeInformation,
});

async function lintEngineFile(
  name: string,
  code: string,
): Promise<Linter.LintMessage[]> {
  const results = await eslint.lintText(code, {
    filePath: path.join(workspaceRoot, 'libs/sim-engine/src', name),
  });
  return results.flatMap((result) => result.messages);
}

describe('engine lint rules', { timeout: 30_000 }, () => {
  it.each([
    { api: 'Math.random()', ruleId: 'no-restricted-properties' },
    { api: 'globalThis.Math.random()', ruleId: 'no-restricted-syntax' },
    { api: 'Date.now()', ruleId: 'no-restricted-properties' },
    { api: 'globalThis.Date.now()', ruleId: 'no-restricted-syntax' },
    { api: 'new Date()', ruleId: 'no-restricted-syntax' },
    { api: 'Date()', ruleId: 'no-restricted-syntax' },
    { api: 'performance.now()', ruleId: 'no-restricted-properties' },
    { api: 'Math.log(2)', ruleId: 'no-restricted-properties' },
    { api: 'Math.exp(2)', ruleId: 'no-restricted-properties' },
    { api: 'Math.pow(2, 3)', ruleId: 'no-restricted-properties' },
    { api: '2 ** 51', ruleId: 'no-restricted-syntax' },
  ])('rejects $api in the engine', async ({ api, ruleId }) => {
    const code = `export const value = ${api};\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId, line: 1 }),
    );
  });

  it.each([
    { name: '../measurements/limits/value.ts' },
    { name: 'modes/value.long.spec.ts' },
  ])('accepts performance.now in $name', async ({ name }) => {
    const code = `export const value = performance.now();\n`;

    const messages = await lintEngineFile(name, code);

    expect(messages).toEqual([]);
  });

  it('rejects performance.now in a spec that is not long', async () => {
    const code = `export const value = performance.now();\n`;

    const messages = await lintEngineFile('modes/value.spec.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-properties', line: 1 }),
    );
  });

  it.each([
    { name: '../measurements/limits/value.ts', api: 'Date.now()' },
    { name: 'modes/value.long.spec.ts', api: 'Math.random()' },
  ])('still rejects $api in $name', async ({ name, api }) => {
    const code = `export const value = ${api};\n`;

    const messages = await lintEngineFile(name, code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-properties', line: 1 }),
    );
  });

  it('rejects the exponent assignment operator in the engine', async () => {
    const code = `let base = 2;\nbase **= 3;\nexport const value = base;\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-syntax', line: 2 }),
    );
  });

  it.each([{ api: 'Math.sqrt(2)' }, { api: '2n ** 127n' }])(
    'accepts $api in the engine',
    async ({ api }) => {
      const code = `export const value = ${api};\n`;

      const messages = await lintEngineFile('value.ts', code);

      expect(messages).toEqual([]);
    },
  );

  it('allows Math.log in a spec', async () => {
    const code = `export const value = Math.log(2);\n`;

    const messages = await lintEngineFile('rng/value.spec.ts', code);

    expect(messages).toEqual([]);
  });

  it.each([
    { specifier: 'react' },
    { specifier: 'react-dom' },
    { specifier: 'three' },
    { specifier: '@react-three/fiber' },
  ])('rejects importing $specifier in the engine', async ({ specifier }) => {
    const code = `import { thing } from '${specifier}';\n\nexport const value = thing;\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({
        ruleId: '@typescript-eslint/no-restricted-imports',
        line: 1,
      }),
    );
  });

  it.each([
    { name: 'window' },
    { name: 'document' },
    { name: 'navigator' },
    { name: 'fetch' },
    { name: 'localStorage' },
  ])('rejects the browser global $name in the engine', async ({ name }) => {
    const code = `export const value = ${name};\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-globals', line: 1 }),
    );
  });

  it('allows a type import from the plant schema in the engine', async () => {
    const code = `import type { PlantDraft } from '@takt/plant-schema';\n\nexport type Draft = PlantDraft;\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toEqual([]);
  });

  it('rejects a value import from the plant schema in the engine', async () => {
    const code = `import { plantSchema } from '@takt/plant-schema';\n\nexport const schema = plantSchema;\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toEqual([
      expect.objectContaining({
        ruleId: '@typescript-eslint/no-restricted-imports',
        line: 1,
      }),
    ]);
  });

  it('allows importing applyScenario from its plant schema path in engine code', async () => {
    const code = `import { applyScenario } from '@takt/plant-schema/apply-scenario';\n\nexport const apply = applyScenario;\n`;

    const messages = await lintEngineFile('model/value.ts', code);

    expect(messages).toEqual([]);
  });

  it('allows importing PLANT_LIMITS from its plant schema path in engine code', async () => {
    const code = `import { PLANT_LIMITS } from '@takt/plant-schema/limits';\n\nexport const limits = PLANT_LIMITS;\n`;

    const messages = await lintEngineFile('replication/value.ts', code);

    expect(messages).toEqual([]);
  });

  it.each([
    { name: 'PLANT_LIMITS', from: '@takt/plant-schema' },
    { name: 'applyScenario', from: '@takt/plant-schema' },
    { name: 'validatePlant', from: '@takt/plant-schema' },
    { name: 'validatePlant', from: '@takt/plant-schema/src/validate-plant.js' },
  ])(
    'rejects importing $name from $from in engine code',
    async ({ name, from }) => {
      const code = `import { ${name} } from '${from}';\n\nexport const value = ${name};\n`;

      const messages = await lintEngineFile('model/value.ts', code);

      expect(messages).toEqual([
        expect.objectContaining({
          ruleId: '@typescript-eslint/no-restricted-imports',
          line: 1,
        }),
      ]);
    },
  );

  it('allows value imports from the plant schema in engine specs', async () => {
    const code = `import { validatePlant } from '@takt/plant-schema';\n\nexport const validate = validatePlant;\n`;

    const messages = await lintEngineFile('model/value.spec.ts', code);

    expect(messages).toEqual([]);
  });

  it('rejects importing a test helper from engine code', async () => {
    const code = `import { catchError } from '../tests/helpers/catch-error.js';\n\nexport const value = catchError;\n`;

    const messages = await lintEngineFile('rng/value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({
        ruleId: '@typescript-eslint/no-restricted-imports',
        line: 1,
      }),
    );
  });

  it('allows a spec to import a test helper', async () => {
    const code = `import { catchError } from '../tests/helpers/catch-error.js';\n\nexport const value = catchError;\n`;

    const messages = await lintEngineFile('rng/value.spec.ts', code);

    expect(messages).not.toContainEqual(
      expect.objectContaining({
        ruleId: '@typescript-eslint/no-restricted-imports',
      }),
    );
  });

  it('rejects enum declarations', async () => {
    const code = `export enum Mode {\n  Run,\n}\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-syntax', line: 1 }),
    );
  });

  it('rejects default exports', async () => {
    const code = `const answer = 42;\n\nexport default answer;\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-restricted-exports', line: 3 }),
    );
  });

  it('rejects console calls', async () => {
    const code = `console.log('value');\n`;

    const messages = await lintEngineFile('value.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-console', line: 1 }),
    );
  });

  it('rejects file names that are not kebab-case', async () => {
    const code = `export const value = 1;\n`;

    const messages = await lintEngineFile('stationState.ts', code);

    expect(messages).toContainEqual(
      expect.objectContaining({
        ruleId: 'check-file/filename-naming-convention',
      }),
    );
  });

  it('accepts a file that follows every rule', async () => {
    const code = `export interface Station {\n  readonly cycleSec: number;\n}\n\nexport function totalCycleSec(stations: readonly Station[]): number {\n  return stations.reduce((sum, station) => sum + station.cycleSec, 0);\n}\n`;

    const messages = await lintEngineFile('station.ts', code);

    expect(messages).toEqual([]);
  });

  it('accepts a default export in a config file', async () => {
    const code = `export default {};\n`;

    const messages = await lintEngineFile('vite.config.ts', code);

    expect(messages).toEqual([]);
  });

  it.each([{ name: 'plant.spec.ts' }, { name: 'vite.config.ts' }])(
    'accepts $name as a file name',
    async ({ name }) => {
      const code = `export const value = 1;\n`;

      const messages = await lintEngineFile(name, code);

      expect(messages).toEqual([]);
    },
  );
});
