import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generateProject } from '../index.js';
import { renderPlaceholderIcon, tauriIdentifier } from '../desktop-app.generator.js';
import { backendConfig } from './fixtures/backend-config.js';

describe('Tauri desktop template (integration)', () => {
  it('scaffolds a React + Vite frontend with a least-privilege Tauri v2 shell', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'init-desktop-'));
    try {
      const config = backendConfig('axum');
      config.stack.applicationTypes = ['desktop', 'backend'];
      config.stack.frameworks = ['axum', 'tauri', 'vitest'];
      config.workspace.apps = [
        ...config.workspace.apps.filter((app) => app.kind === 'backend'),
        { name: 'desktop', language: 'typescript', framework: 'tauri', kind: 'desktop' },
      ];
      const result = await generateProject(dir, config);
      const base = path.join(dir, 'apps/desktop');
      for (const file of [
        'index.html',
        'src/main.tsx',
        'src/desktop-bridge.ts',
        'src-tauri/Cargo.toml',
        'src-tauri/src/lib.rs',
        'src-tauri/src/main.rs',
        'src-tauri/build.rs',
        'src-tauri/capabilities/default.json',
        'src-tauri/icons/icon.png',
      ])
        expect(result.filesCreated).toContain(`apps/desktop/${file}`);

      const pkg = JSON.parse(await fs.readFile(path.join(base, 'package.json'), 'utf8'));
      expect(pkg.scripts['desktop:dev']).toBe('tauri dev');
      expect(pkg.dependencies['@tauri-apps/api']).toBe('2.12.5');
      expect(pkg.devDependencies['@tauri-apps/cli']).toBe('2.12.6');
      expect(pkg.devDependencies.vite).toBeDefined();

      const conf = JSON.parse(
        await fs.readFile(path.join(base, 'src-tauri/tauri.conf.json'), 'utf8'),
      );
      expect(conf.identifier).toBe('com.chatify-stack.desktop');
      expect(conf.build).toMatchObject({
        devUrl: 'http://localhost:1420',
        frontendDist: '../dist',
      });
      const capability = JSON.parse(
        await fs.readFile(path.join(base, 'src-tauri/capabilities/default.json'), 'utf8'),
      );
      expect(capability.permissions).toEqual(['core:default']);

      const cargo = await fs.readFile(path.join(base, 'src-tauri/Cargo.toml'), 'utf8');
      expect(cargo).toContain('tauri = { version = "=2.12.7"');
      expect(cargo).toMatch(/\n\[workspace\]\n/);
      const rootCargo = await fs.readFile(path.join(dir, 'Cargo.toml'), 'utf8');
      expect(rootCargo).not.toContain('src-tauri');

      const project = JSON.parse(await fs.readFile(path.join(base, 'project.json'), 'utf8'));
      expect(project.targets.build.options.command).toBe('npm run build');
      expect(project.targets['cargo-test'].options.cwd).toBe('apps/desktop/src-tauri');
      expect(await fs.readFile(path.join(base, 'vite.config.ts'), 'utf8')).toContain(
        'strictPort: true',
      );
      expect(result.filesCreated).toContain('packages/ui-web/package.json');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('renders a valid RGBA PNG icon and a reverse-domain identifier', () => {
    const png = renderPlaceholderIcon(16);
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(16);
    expect(png[25]).toBe(6);
    expect(tauriIdentifier('9lives', 'My App!')).toBe('com.app-9lives.my-app');
  });
});
