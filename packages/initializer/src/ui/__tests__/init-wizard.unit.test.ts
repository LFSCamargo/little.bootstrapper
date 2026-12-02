import React from 'react';
import { PassThrough } from 'node:stream';
import { render } from 'ink';
import { describe, it, expect } from 'vitest';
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

describe('InitWizardScreen interactive flow (regression)', () => {
  it.each([false, true])(
    'proceeds through the wizard without an optional Makefile prompt (native language: %s)',
    async (native) => {
      const { stdout, stdin, getOutput } = createInteractiveStreams();

      const instance = render(
        React.createElement(
          PlanetThemeProvider,
          null,
          React.createElement(InitWizardScreen, {
            cwd: '/tmp',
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

      try {
        // 1. app-types -> 2. repo-name -> 3. description -> 4. author -> 5. codeowners -> 6. languages
        await waitForOutput(getOutput, 'What kind of applications will you build?');
        expect(getOutput()).toContain('Desktop');
        await press('\r');
        await waitForOutput(getOutput, 'Repo Name (no spaces):');
        await press('\r');
        await waitForOutput(getOutput, 'Description:');
        await press('\r');
        await waitForOutput(getOutput, 'GitHub Author Handle:');
        await press('\r');
        await waitForOutput(getOutput, 'Setup CODEOWNERS?');
        await press('\r');
        await waitForOutput(getOutput, 'Select Languages:');
        if (native) {
          await press('\u001b[B');
          await press(' ');
        }
        await press('\r');

        await waitForOutput(getOutput, 'JS/TS Package Manager:');

        // 6. package-manager: press Enter on default ('yarn') -> Node.js version for .nvmrc
        await press('\r');
        await waitForOutput(getOutput, 'Node.js version for .nvmrc');
        expect(getOutput()).toContain('Why these versions:');
        expect(getOutput()).toContain('Active LTS (recommended)');
        await press('\r');
        await waitForOutput(getOutput, 'Root-Only Linter');

        await press('\r');
        await waitForOutput(getOutput, 'Select Frameworks, Design Systems, CSS, Testing');
        expect(getOutput()).not.toContain('Use Makefiles for non-JavaScript Projects?');

        // 9. frameworks -> 10. domains -> 11. tools -> 12. agents -> 13. mcps
        await press('\r');
        await waitForOutput(getOutput, 'Select Project Domains');
        await press('\r');
        await waitForOutput(getOutput, 'Select Additional Tools');
        await press('\r');
        await waitForOutput(getOutput, 'Select Universal AI Agents:');
        await press('\r');
        await waitForOutput(getOutput, 'Select Verified Safe MCP Servers');
        await press('\r');

        await waitForOutput(getOutput, 'Workspace Applications & Packages');
        expect(getOutput()).toContain('apps/api');
        expect(getOutput()).toContain('apps/web');
        expect(getOutput()).toContain('packages/contracts');

        // 14. apps-packages: press Enter on first option ("Continue to Architecture Selector")
        await press('\r');

        await waitForOutput(getOutput, 'Architecture Pattern:');

        // 14. arch-pattern -> 15. folder-org -> 16. file-naming -> 17. test-org (all defaultValue Selects)
        await press('\r');
        await waitForOutput(getOutput, 'Folder Organization');

        await press('\r');
        await waitForOutput(getOutput, 'File Naming Convention: per App / Package');
        expect(getOutput()).toContain('Change apps/web (kebab-case)');
        if (native) {
          expect(getOutput()).toContain('snake_case (required)');
          expect(getOutput()).not.toContain('Change apps/api-chi');
        }

        await press('\r');
        await waitForOutput(getOutput, 'Test File Organization:');

        await press('\r');
        await waitForOutput(getOutput, 'Enable test coverage threshold enforcement');

        // 18. coverage-enabled -> 19. coverage-threshold -> 20. arch-options -> 21. preview
        await press('\r');
        await waitForOutput(getOutput, 'Minimum Coverage Threshold');
        await press('\r');
        await waitForOutput(getOutput, 'Architecture Additional Options:');
        await press('\r');

        await waitForOutput(getOutput, 'Form Responses & Project Setup');
        expect(getOutput()).toContain('Confirm & Launch little.bootstrapper Delivery!');
      } finally {
        instance.unmount();
      }
    },
  );
});
