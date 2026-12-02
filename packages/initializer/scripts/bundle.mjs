// Bundles the CLI into a single dist/cli.js for publishing.
// Workspace-only packages (@little-bootstrapper/ui-cli) are inlined; runtime
// dependencies listed in package.json stay external and install normally.
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const external = Object.keys(pkg.dependencies ?? {}).flatMap((name) => [name, `${name}/*`]);

await build({
  entryPoints: [new URL('../src/cli.tsx', import.meta.url).pathname],
  outfile: new URL('../dist/cli.js', import.meta.url).pathname,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  jsx: 'automatic',
  external,
  logLevel: 'info',
});
