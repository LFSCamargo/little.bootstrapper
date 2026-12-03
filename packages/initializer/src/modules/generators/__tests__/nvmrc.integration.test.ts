import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generateProject } from '../index.js';
import { DEFAULT_NODE_VERSION } from '../../catalog/index.js';
import { backendConfig } from './fixtures/backend-config.js';
import type { BootstrapConfig } from '../../../types/index.js';

async function generate(mutate: (config: BootstrapConfig) => void) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nvmrc-'));
  const config = backendConfig('axum');
  config.stack.languages = ['typescript'];
  config.stack.frameworks = ['hono', 'vitest'];
  config.workspace = {
    apps: [{ name: 'api', language: 'typescript', framework: 'hono', kind: 'backend' }],
    packages: [],
  };
  mutate(config);
  await generateProject(dir, config);
  return dir;
}

describe('.nvmrc generation (integration)', () => {
  it('writes the chosen Node.js version and makes CI read it', async () => {
    const dir = await generate((config) => {
      config.stack.nodeVersion = '24.1.0';
    });
    try {
      expect(await fs.readFile(path.join(dir, '.nvmrc'), 'utf8')).toBe('v24.1.0\n');
      const ci = await fs.readFile(path.join(dir, '.github/workflows/pr-validation.yml'), 'utf8');
      expect(ci).toContain('node-version-file: .nvmrc');
      expect(ci).not.toContain("node-version: '22'");
      expect(await fs.readFile(path.join(dir, 'README.md'), 'utf8')).toContain('v24.1.0');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('defaults to the recommended LTS when no version was chosen', async () => {
    const dir = await generate(() => undefined);
    try {
      expect(await fs.readFile(path.join(dir, '.nvmrc'), 'utf8')).toBe(
        `v${DEFAULT_NODE_VERSION}\n`,
      );
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('pins Bun, configures CI, and skips .nvmrc for Bun projects', async () => {
    const dir = await generate((config) => {
      config.stack.packageManager = 'bun';
      config.stack.nodeVersion = '24.1.0';
    });
    try {
      await expect(fs.stat(path.join(dir, '.nvmrc'))).rejects.toThrow();
      const ci = await fs.readFile(path.join(dir, '.github/workflows/pr-validation.yml'), 'utf8');
      expect(ci).not.toContain('node-version-file');
      expect(await fs.readFile(path.join(dir, '.bun-version'), 'utf8')).toBe('1.4.5\n');
      expect(ci).toContain('bun-version-file: .bun-version');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
