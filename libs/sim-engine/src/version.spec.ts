import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ENGINE_VERSION } from './version.js';

describe('ENGINE_VERSION', () => {
  it('RN-SIM-001: the engine version equals the package version', () => {
    const packageJson: unknown = JSON.parse(
      readFileSync(path.join(import.meta.dirname, '../package.json'), 'utf8'),
    );

    expect(packageJson).toMatchObject({ version: ENGINE_VERSION });
  });
});
