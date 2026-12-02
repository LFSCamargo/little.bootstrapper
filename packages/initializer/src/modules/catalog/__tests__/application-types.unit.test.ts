import { describe, it, expect } from 'vitest';
import {
  APPLICATION_TYPES,
  FRAMEWORKS,
  WORKSPACE_KINDS,
  defaultWorkspaces,
  filterFrameworksByApplicationTypes,
  getFrameworksForWorkspace,
  isWorkspaceKindAllowed,
  recommendedFrameworks,
} from '../index.js';
import { BootstrapConfigSchema, InitCommandArgsSchema } from '../../validation/index.js';

const ids = (types: Parameters<typeof filterFrameworksByApplicationTypes>[1]) =>
  filterFrameworksByApplicationTypes(FRAMEWORKS, types).map((fw) => fw.id);

describe('application types (unit)', () => {
  it('offers CLI, Mobile, Web, Desktop and Backend', () => {
    expect(APPLICATION_TYPES.map((t) => t.id)).toEqual([
      'cli',
      'mobile',
      'web',
      'desktop',
      'backend',
    ]);
    expect(WORKSPACE_KINDS.map((k) => k.id)).toContain('desktop');
  });

  it('lists Tauri as the desktop framework and no longer as a web framework', () => {
    expect(getFrameworksForWorkspace('typescript', 'yarn', 'desktop').map((fw) => fw.id)).toEqual([
      'tauri',
    ]);
    expect(getFrameworksForWorkspace('typescript', 'yarn', 'web').map((fw) => fw.id)).not.toContain(
      'tauri',
    );
  });

  it('narrows frameworks to the selected application types', () => {
    const cli = ids(['cli']);
    expect(cli).toContain('ink');
    expect(cli).toContain('vitest');
    expect(cli).not.toContain('nextjs');
    expect(cli).not.toContain('hono');
    expect(cli).not.toContain('tauri');
    expect(cli).not.toContain('nativewind');

    const desktop = ids(['desktop']);
    expect(desktop).toEqual(expect.arrayContaining(['tauri', 'shadcn', 'tailwindcss']));
    expect(desktop).not.toContain('nextjs');

    expect(ids(['backend'])).toEqual(expect.arrayContaining(['hono', 'chi', 'axum', 'drizzle']));
    expect(ids(['mobile'])).toEqual(expect.arrayContaining(['react-native', 'nativewind']));
    expect(ids(undefined)).toEqual(FRAMEWORKS.map((fw) => fw.id));
  });

  it('recommends frameworks only for the selected application types', () => {
    expect(recommendedFrameworks(['typescript'], ['desktop'])).toEqual([
      'tauri',
      'vitest',
      'playwright',
      'shadcn',
      'aceternity-ui',
    ]);
    expect(recommendedFrameworks(['typescript', 'golang'], ['cli'])).toEqual([
      'ink',
      'vitest',
      'playwright',
    ]);
    expect(recommendedFrameworks(['typescript'])).not.toContain('tauri');
  });

  it('plans a desktop app only when Desktop is selected', () => {
    expect(
      defaultWorkspaces(['typescript'], ['tauri', 'nextjs'], 'yarn', ['desktop']).apps,
    ).toEqual([{ name: 'desktop', language: 'typescript', framework: 'tauri', kind: 'desktop' }]);
    expect(
      defaultWorkspaces(['typescript'], ['tauri', 'hono'], 'yarn', ['backend']).apps.map(
        (app) => app.kind,
      ),
    ).toEqual(['backend']);
    expect(isWorkspaceKindAllowed('library', ['cli'])).toBe(true);
    expect(isWorkspaceKindAllowed('web', ['cli'])).toBe(false);
    expect(isWorkspaceKindAllowed('web', undefined)).toBe(true);
  });

  it('validates application types in config and init args', () => {
    const args = {
      name: 'demo',
      description: 'demo',
      author: 'dev',
      codeowners: false,
      monorepo: true,
      languages: ['typescript'],
      packageManager: 'yarn',
      frameworks: [],
      mcps: [],
      outDir: '/tmp/demo',
    };
    expect(
      InitCommandArgsSchema.safeParse({ ...args, applicationTypes: ['desktop'] }).success,
    ).toBe(true);
    expect(InitCommandArgsSchema.safeParse({ ...args, applicationTypes: ['watch'] }).success).toBe(
      false,
    );
    expect(BootstrapConfigSchema.shape.stack.shape.applicationTypes.safeParse([]).success).toBe(
      false,
    );
  });
});
