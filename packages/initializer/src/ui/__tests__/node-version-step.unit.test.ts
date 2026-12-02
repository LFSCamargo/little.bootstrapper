import React from 'react';
import { PassThrough } from 'node:stream';
import { render } from 'ink';
import { describe, it, expect, vi } from 'vitest';
import { PlanetThemeProvider } from '@little-bootstrapper/ui-cli';
import { InitWizardScreen } from '../screens/InitWizardScreen.js';

function createInteractiveStreams() {
  const stdout = new PassThrough() as PassThrough & { columns?: number; rows?: number };
  stdout.columns = 120;
  stdout.rows = 40;
  const chunks: string[] = [];
  stdout.on('data', (chunk: Buffer | string) => {
    chunks.push(chunk.toString());
  });

  const stdin = new PassThrough() as PassThrough & {
    isTTY?: boolean;
    setRawMode?: (mode: boolean) => typeof stdin;
    ref?: () => typeof stdin;
    unref?: () => typeof stdin;
  };
  stdin.isTTY = true;
  stdin.setRawMode = () => stdin;
  stdin.ref = () => stdin;
  stdin.unref = () => stdin;

  return {
    stdout,
    stdin,
    getOutput: () => chunks.join(''),
  };
}

const tick = (ms = 60) => new Promise((r) => setTimeout(r, ms));

async function waitForOutput(getOutput: () => string, needle: string, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (getOutput().includes(needle)) return;
    await tick(20);
  }
  expect(getOutput()).toContain(needle);
}

const RELEASES = [
  { version: 'v26.13.1', lts: 'Lithium' },
  { version: 'v24.1.0', lts: 'Krypton' },
  { version: 'v24.0.2', lts: 'Krypton' },
  { version: 'v25.9.0', lts: false },
];

async function openNodeStep(fetcher: () => Promise<typeof RELEASES>) {
  const { stdout, stdin, getOutput } = createInteractiveStreams();
  const instance = render(
    React.createElement(
      PlanetThemeProvider,
      null,
      React.createElement(InitWizardScreen, {
        cwd: '/tmp',
        nodeVersionFetcher: fetcher,
        onBackToMenu: () => undefined,
        onCompleted: () => undefined,
      }),
    ),
    {
      stdout: stdout as unknown as NodeJS.WriteStream,
      stdin: stdin as unknown as NodeJS.ReadStream,
      patchConsole: false,
    },
  );
  const press = async (key: string) => {
    stdin.write(key);
    await tick(60);
  };
  for (const needle of [
    'What kind of applications will you build?',
    'Repo Name (no spaces):',
    'Description:',
    'GitHub Author Handle:',
    'Setup CODEOWNERS?',
    'Select Languages:',
    'JS/TS Package Manager:',
  ]) {
    await waitForOutput(getOutput, needle);
    await press('\r');
  }
  await waitForOutput(getOutput, 'Node.js version for .nvmrc');
  for (let i = 0; i < 3; i += 1) await press('\u001b[B');
  await press('\r');
  await waitForOutput(getOutput, 'Node.js version (e.g. 24.1.0):');
  return { instance, press, getOutput };
}

describe('Node.js version step (regression)', () => {
  it('resolves a partial custom version against the release index', async () => {
    const fetcher = vi.fn().mockResolvedValue(RELEASES);
    const { instance, press, getOutput } = await openNodeStep(fetcher);
    try {
      await press('24');
      await press('\r');
      await waitForOutput(getOutput, 'Found Node.js v24.1.0 (LTS "Krypton")');
      await waitForOutput(getOutput, 'Root-Only Linter');
      expect(fetcher).toHaveBeenCalledOnce();
      // Esc twice: back to the custom input, then back to the version selector
      await press('\u001b');
      await waitForOutput(getOutput, 'Node.js version (e.g. 24.1.0): 24');
      await press('\u001b');
      await waitForOutput(getOutput, 'Specific version: v24.1.0 (change)');
    } finally {
      instance.unmount();
    }
  });

  it('rejects versions that do not exist', async () => {
    const { instance, press, getOutput } = await openNodeStep(vi.fn().mockResolvedValue(RELEASES));
    try {
      await press('24.9.9');
      await press('\r');
      await waitForOutput(getOutput, 'does not exist on nodejs.org');
      expect(getOutput()).not.toContain('Root-Only Linter');
    } finally {
      instance.unmount();
    }
  });

  it('allows an exact version offline after a second confirmation', async () => {
    const { instance, press, getOutput } = await openNodeStep(
      vi.fn().mockRejectedValue(new Error('getaddrinfo ENOTFOUND nodejs.org')),
    );
    try {
      await press('24.1.0');
      await press('\r');
      await waitForOutput(getOutput, 'Press Enter again to use v24.1.0 anyway.');
      await press('\r');
      await waitForOutput(getOutput, 'Using unverified Node.js v24.1.0');
    } finally {
      instance.unmount();
    }
  });
});
