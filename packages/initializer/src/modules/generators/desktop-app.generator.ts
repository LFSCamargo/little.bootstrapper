import fs from 'node:fs/promises';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import type { BootstrapConfig, WorkspaceEntry } from '../../types/index.js';
import { rustPackageName } from './rust-contracts.generator.js';
import { rustFormatTargets } from './native.generator.js';

/** Pinned Tauri v2 crates matching the audited @tauri-apps/api & @tauri-apps/cli releases. */
export const TAURI_CRATE_VERSIONS = {
  tauri: '=2.12.7',
  'tauri-build': '=2.7.6',
  serde: '=1.0.229',
} as const;

export const TAURI_DEV_PORT = 1420;

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Minimal RGBA PNG placeholder icon; Tauri's generate_context! requires an RGBA icon file. */
export function renderPlaceholderIcon(size = 32): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const row = Buffer.concat([
    Buffer.from([0]),
    Buffer.alloc(size * 4, Buffer.from([0x2f, 0x9e, 0x8f, 0xff])),
  ]);
  const pixels = Buffer.concat(Array.from({ length: size }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function tauriIdentifier(project: string, app: string): string {
  const segment = (value: string) => {
    const cleaned = value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/^-+|-+$/g, '');
    return /^[a-z]/.test(cleaned) ? cleaned : `app-${cleaned || 'desktop'}`;
  };
  return `com.${segment(project)}.${segment(app)}`;
}

function tauriLibName(project: string, app: string): string {
  return `${rustPackageName(project, app).replace(/-/g, '_')}_lib`;
}

export function tauriViteConfig(): string {
  return `import { defineConfig } from 'vite';

// Tauri expects a fixed dev server port and serves the static build from ../dist.
export default defineConfig({
  clearScreen: false,
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  server: {
    port: ${TAURI_DEV_PORT},
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
    proxy: { '/health': process.env.API_URL ?? 'http://127.0.0.1:4000' },
  },
});
`;
}

/** Writes the Rust/Tauri shell (src-tauri/) plus the typed frontend bridge for a desktop app. */
export async function scaffoldTauriShell(
  appDir: string,
  relBase: string,
  app: WorkspaceEntry,
  config: BootstrapConfig,
): Promise<string[]> {
  const project = config.project.name;
  const crate = rustPackageName(project, app.name);
  const lib = tauriLibName(project, app.name);
  const pm = config.stack.packageManager;
  const tauriDir = path.join(appDir, 'src-tauri');
  await fs.mkdir(path.join(tauriDir, 'src'), { recursive: true });
  await fs.mkdir(path.join(tauriDir, 'capabilities'), { recursive: true });
  await fs.mkdir(path.join(tauriDir, 'icons'), { recursive: true });

  const files: Record<string, string | Buffer> = {
    'vite.config.ts': tauriViteConfig(),
    'src-tauri/Cargo.toml': `[package]
name = "${crate}"
version = "0.1.0"
edition = "2021"

[lib]
name = "${lib}"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "${TAURI_CRATE_VERSIONS['tauri-build']}", features = [] }

[dependencies]
tauri = { version = "${TAURI_CRATE_VERSIONS.tauri}", features = [] }
serde = { version = "${TAURI_CRATE_VERSIONS.serde}", features = ["derive"] }

# Standalone Cargo workspace so the desktop shell never joins the root native workspace.
[workspace]
`,
    'src-tauri/build.rs': 'fn main() {\n    tauri_build::build()\n}\n',
    'src-tauri/src/main.rs': `// Prevents an additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    ${lib}::run()
}
`,
    'src-tauri/src/lib.rs': `use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub project: String,
    pub app: String,
    pub version: String,
}

pub fn app_info_payload() -> AppInfo {
    AppInfo {
        project: "${project}".to_string(),
        app: "${app.name}".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

/// Typed, input-free command exposed to the frontend through the Tauri IPC bridge.
#[tauri::command]
fn app_info() -> AppInfo {
    app_info_payload()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![app_info])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn app_info_reports_workspace_metadata() {
        let info = app_info_payload();
        assert_eq!(info.app, "${app.name}");
        assert_eq!(info.version, env!("CARGO_PKG_VERSION"));
    }
}
`,
    'src-tauri/tauri.conf.json': `${JSON.stringify(
      {
        $schema: 'https://schema.tauri.app/config/2',
        productName: project,
        version: '0.1.0',
        identifier: tauriIdentifier(project, app.name),
        build: {
          beforeDevCommand: `${pm} run dev`,
          devUrl: `http://localhost:${TAURI_DEV_PORT}`,
          beforeBuildCommand: `${pm} run build`,
          frontendDist: '../dist',
        },
        app: {
          windows: [{ title: project, width: 1024, height: 720, resizable: true }],
          security: {
            csp: "default-src 'self'; connect-src 'self' ipc: http://ipc.localhost http://127.0.0.1:4000; style-src 'self' 'unsafe-inline'",
          },
        },
        bundle: { active: true, targets: 'all', icon: ['icons/icon.png'] },
      },
      null,
      2,
    )}\n`,
    // Least-privilege capability: only core defaults for the main window.
    'src-tauri/capabilities/default.json': `${JSON.stringify(
      {
        $schema: '../gen/schemas/desktop-schema.json',
        identifier: 'default',
        description: 'Least-privilege capability for the main window',
        windows: ['main'],
        permissions: ['core:default'],
      },
      null,
      2,
    )}\n`,
    'src-tauri/icons/icon.png': renderPlaceholderIcon(),
    'src-tauri/.gitignore': '/target/\n/gen/schemas\n',
    'src/desktop-bridge.ts': `import { invoke, isTauri } from '@tauri-apps/api/core';

export interface DesktopAppInfo {
  project: string;
  app: string;
  version: string;
}

export const BROWSER_FALLBACK: DesktopAppInfo = {
  project: '${project}',
  app: '${app.name}',
  version: '0.1.0',
};

/** True only inside the Tauri webview; plain browsers and tests use the fallback. */
export function isDesktopRuntime(): boolean {
  return isTauri();
}

export async function getDesktopAppInfo(): Promise<DesktopAppInfo> {
  if (!isDesktopRuntime()) return BROWSER_FALLBACK;
  return invoke<DesktopAppInfo>('app_info');
}
`,
    'src/__tests__/desktop-bridge.test.ts': `import { describe, it, expect } from 'vitest';
import { BROWSER_FALLBACK, getDesktopAppInfo, isDesktopRuntime } from '../desktop-bridge.js';

describe('desktop bridge', () => {
  it('falls back to static metadata outside the Tauri webview', async () => {
    expect(isDesktopRuntime()).toBe(false);
    await expect(getDesktopAppInfo()).resolves.toEqual(BROWSER_FALLBACK);
  });
});
`,
  };

  for (const [file, content] of Object.entries(files)) {
    await fs.writeFile(path.join(appDir, file), content);
  }
  return Object.keys(files).map((file) => `${relBase}/${file}`);
}

/** Extra Nx targets; build/test stay frontend-only so CI does not require the Rust toolchain. */
export function tauriNxTargets(relBase: string): Record<string, unknown> {
  const run = (command: string, cwd = relBase) => ({
    executor: 'nx:run-commands',
    options: { command, cwd },
  });
  return {
    'desktop-dev': run('npm run desktop:dev'),
    'desktop-build': run('npm run desktop:build'),
    'cargo-test': run('cargo test', `${relBase}/src-tauri`),
    ...rustFormatTargets(`${relBase}/src-tauri`),
  };
}
