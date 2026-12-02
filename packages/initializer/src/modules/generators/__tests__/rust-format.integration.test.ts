import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generateModule, generateProject } from '../index.js';
import { RUSTFMT_TOML } from '../native.generator.js';
import { backendConfig } from './fixtures/backend-config.js';
import type { ArchitecturePattern, BootstrapConfig } from '../../../types/index.js';

const hasRustfmt = (() => {
  try {
    execFileSync('rustfmt', ['--version'], { stdio: 'ignore', cwd: os.tmpdir() });
    return true;
  } catch {
    return false;
  }
})();

async function rustFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.rs'))
    .map((e) => path.join(e.parentPath, e.name))
    .filter((file) => !file.includes(`${path.sep}target${path.sep}`));
}

function withDesktop(config: BootstrapConfig): BootstrapConfig {
  config.stack.frameworks = [...config.stack.frameworks, 'tauri'];
  config.workspace.apps = [
    ...config.workspace.apps,
    { name: 'desktop', language: 'typescript', framework: 'tauri', kind: 'desktop' },
  ];
  return config;
}

describe('Rust formatter configuration (integration)', () => {
  it('writes a stable rustfmt config, toolchain file, fmt targets, scripts, and CI step', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rustfmt-config-'));
    try {
      const config = withDesktop(backendConfig('axum'));
      config.stack.prettier = true;
      await generateProject(dir, config);
      expect(await fs.readFile(path.join(dir, 'rustfmt.toml'), 'utf8')).toBe(RUSTFMT_TOML);
      expect(RUSTFMT_TOML).toContain('max_width = 100');
      expect(RUSTFMT_TOML).not.toMatch(/imports_granularity|group_imports|unstable_features/);
      expect(await fs.readFile(path.join(dir, 'rust-toolchain.toml'), 'utf8')).toContain(
        'components = ["rustfmt", "clippy"]',
      );
      for (const [project, cwd] of [
        ['apps/api', 'apps/api'],
        ['packages/contracts', 'packages/contracts'],
        ['apps/desktop', 'apps/desktop/src-tauri'],
      ]) {
        const targets = JSON.parse(
          await fs.readFile(path.join(dir, project, 'project.json'), 'utf8'),
        ).targets;
        expect(targets['fmt-check'].options).toEqual({ command: 'cargo fmt --check', cwd });
        expect(targets.fmt.options.command).toBe('cargo fmt');
      }
      const scripts = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8')).scripts;
      expect(scripts['format:check']).toBe('prettier --check . && nx run-many -t fmt-check');
      expect(scripts['format:rust']).toBe('nx run-many -t fmt');
      const ci = await fs.readFile(path.join(dir, '.github/workflows/pr-validation.yml'), 'utf8');
      expect(ci).toContain('components: rustfmt, clippy');
      expect(ci).toContain('format:check');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('names generated modules with the target workspace convention', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ws-naming-'));
    try {
      const config = backendConfig('axum');
      config.architecture.fileNaming = 'kebab-case';
      config.workspace.apps = config.workspace.apps.map((app) =>
        app.language === 'typescript' ? { ...app, fileNaming: 'PascalCase' as const } : app,
      );
      await generateProject(dir, config);
      const tsFiles = await generateModule(dir, 'billing-ledger', config, 'typescript', 'apps/web');
      expect(tsFiles.map((file) => path.basename(file))).toContain('BillingLedger.ts');
      const rsFiles = await generateModule(dir, 'billing-ledger', config, 'rust', 'apps/api');
      expect(rsFiles.map((file) => path.basename(file))).toContain('billing_ledger.rs');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('skips Rust formatting files for TypeScript-only stacks', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rustfmt-none-'));
    try {
      const config = backendConfig('axum');
      config.stack.languages = ['typescript'];
      config.stack.frameworks = ['hono', 'vitest'];
      config.workspace = {
        apps: [{ name: 'api', language: 'typescript', framework: 'hono', kind: 'backend' }],
        packages: [],
      };
      await generateProject(dir, config);
      await expect(fs.stat(path.join(dir, 'rustfmt.toml'))).rejects.toThrow();
      const scripts = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8')).scripts;
      expect(scripts['format:rust']).toBeUndefined();
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it.skipIf(!hasRustfmt).each([
    ['axum', 'modular'],
    ['hyper', 'modular'],
    ['axum', 'hexagonal'],
    ['hyper', 'clean'],
    ['axum', 'vertical-slice'],
  ] as const)(
    'generates rustfmt-clean code for %s (%s) including generated modules',
    async (framework, pattern: ArchitecturePattern) => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rustfmt-clean-'));
      try {
        const config = withDesktop(backendConfig(framework));
        config.architecture.pattern = pattern;
        await generateProject(dir, config);
        await generateModule(dir, 'billing-ledger', config, 'rust', 'apps/api');
        await generateModule(dir, 'audit', config, 'rust', 'apps/api');
        const files = await rustFiles(dir);
        expect(files.length).toBeGreaterThan(4);
        // cwd outside the project so rustup does not switch toolchains via rust-toolchain.toml
        execFileSync(
          'rustfmt',
          [
            '--check',
            '--edition',
            '2021',
            '--config-path',
            path.join(dir, 'rustfmt.toml'),
            ...files,
          ],
          { cwd: os.tmpdir(), stdio: 'pipe' },
        );
      } finally {
        await fs.rm(dir, { recursive: true, force: true });
      }
    },
  );
});
