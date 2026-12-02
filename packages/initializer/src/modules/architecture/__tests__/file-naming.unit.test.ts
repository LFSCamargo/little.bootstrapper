import { describe, it, expect } from 'vitest';
import {
  LANGUAGE_FILE_NAMING,
  describeWorkspaceFileNaming,
  getFileNamingOptions,
  resolveFileNaming,
  withResolvedFileNaming,
} from '../index.js';
import { WorkspaceEntrySchema } from '../../validation/index.js';

describe('per-workspace file naming (unit)', () => {
  it('defaults TypeScript to kebab-case and locks Rust/Go to snake_case', () => {
    expect(LANGUAGE_FILE_NAMING.typescript[0]).toBe('kebab-case');
    expect(LANGUAGE_FILE_NAMING.rust).toEqual(['snake_case']);
    expect(LANGUAGE_FILE_NAMING.golang).toEqual(['snake_case']);
    expect(getFileNamingOptions('typescript').map((o) => o.example)).toEqual([
      'planet-delivery.service.ts',
      'planetDelivery.service.ts',
      'PlanetDelivery.service.ts',
      'planet_delivery.service.ts',
    ]);
    expect(getFileNamingOptions('rust')).toEqual([
      expect.objectContaining({ id: 'snake_case', example: 'planet_delivery.rs' }),
    ]);
  });

  it('resolves explicit choice, then supported global fallback, then language default', () => {
    expect(
      resolveFileNaming({ language: 'typescript', fileNaming: 'camelCase' }, 'snake_case'),
    ).toBe('camelCase');
    expect(resolveFileNaming({ language: 'typescript' }, 'PascalCase')).toBe('PascalCase');
    expect(resolveFileNaming({ language: 'typescript' })).toBe('kebab-case');
    expect(resolveFileNaming({ language: 'rust' }, 'kebab-case')).toBe('snake_case');
    expect(resolveFileNaming({ language: 'rust', fileNaming: 'camelCase' })).toBe('snake_case');
    expect(resolveFileNaming({ language: 'solidity' }, 'camelCase')).toBe('PascalCase');
  });

  it('stamps and describes naming per app and package', () => {
    const workspace = {
      apps: withResolvedFileNaming(
        [
          { name: 'web', language: 'typescript' as const, fileNaming: 'PascalCase' as const },
          { name: 'api', language: 'rust' as const },
        ],
        'kebab-case',
      ),
      packages: withResolvedFileNaming([{ name: 'contracts', language: 'typescript' as const }]),
    };
    expect(workspace.apps.map((a) => a.fileNaming)).toEqual(['PascalCase', 'snake_case']);
    expect(describeWorkspaceFileNaming(workspace)).toBe(
      'apps/web: PascalCase, apps/api: snake_case, packages/contracts: kebab-case',
    );
  });

  it('rejects naming conventions a language cannot use', () => {
    const entry = { name: 'api', language: 'rust', framework: 'axum' };
    expect(WorkspaceEntrySchema.safeParse({ ...entry, fileNaming: 'snake_case' }).success).toBe(
      true,
    );
    const bad = WorkspaceEntrySchema.safeParse({ ...entry, fileNaming: 'kebab-case' });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.message).toContain('not supported for rust');
  });
});
