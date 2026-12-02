import { describe, it, expect, vi } from 'vitest';
import {
  DEFAULT_NODE_VERSION,
  NODE_VERSION_OPTIONS,
  describeNodeLookup,
  lookupNodeVersion,
  normalizeNodeVersionInput,
  shouldShipNvmrc,
} from '../index.js';
import { BootstrapConfigSchema } from '../../validation/index.js';

const releases = [
  { version: 'v26.13.1', lts: 'Lithium' as const },
  { version: 'v24.22.3', lts: 'Krypton' as const },
  { version: 'v24.9.0', lts: 'Krypton' as const },
  { version: 'v24.10.0', lts: 'Krypton' as const },
  { version: 'v25.9.0', lts: false as const },
  { version: 'v27.0.0-alpha.0.2.0', lts: false as const },
];
const fetcher = () => Promise.resolve(releases);

describe('Node.js version catalog (unit)', () => {
  it('ships a short list of pinned LTS recommendations, each with a reason', () => {
    expect(NODE_VERSION_OPTIONS.length).toBeLessThanOrEqual(4);
    expect(DEFAULT_NODE_VERSION).toBe('26.13.1');
    for (const option of NODE_VERSION_OPTIONS) {
      expect(option.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(option.reason.length).toBeGreaterThan(20);
      expect(option.label).toMatch(/LTS/);
    }
  });

  it('normalizes user input', () => {
    expect(normalizeNodeVersionInput(' v24.1.0 ')).toBe('24.1.0');
    expect(normalizeNodeVersionInput('24')).toBe('24');
    expect(normalizeNodeVersionInput('lts/*')).toBeNull();
    expect(normalizeNodeVersionInput('24.1.0.1')).toBeNull();
  });

  it('finds exact versions and resolves partial versions to the newest patch', async () => {
    await expect(lookupNodeVersion('24.9.0', fetcher)).resolves.toMatchObject({
      status: 'found',
      version: '24.9.0',
    });
    await expect(lookupNodeVersion('24', fetcher)).resolves.toMatchObject({
      status: 'found',
      version: '24.22.3',
    });
    await expect(lookupNodeVersion('24.1', fetcher)).resolves.toEqual({
      status: 'not-found',
      requested: '24.1',
    });
    await expect(lookupNodeVersion('27', fetcher)).resolves.toMatchObject({ status: 'not-found' });
    await expect(lookupNodeVersion('nope', fetcher)).resolves.toMatchObject({ status: 'invalid' });
  });

  it('reports network failures as unverified and warns about non-LTS releases', async () => {
    const offline = vi.fn().mockRejectedValue(new Error('ENOTFOUND'));
    const result = await lookupNodeVersion('24.1.0', offline);
    expect(result).toMatchObject({ status: 'unverified', error: 'ENOTFOUND' });
    expect(describeNodeLookup(result)).toContain('Could not reach nodejs.org');
    const current = await lookupNodeVersion('25.9.0', fetcher);
    expect(describeNodeLookup(current)).toContain('not an LTS release');
  });

  it('ships .nvmrc only for TypeScript projects not on Bun, and validates the version', () => {
    const stack = (languages: ('typescript' | 'rust')[], packageManager: 'yarn' | 'bun') => ({
      stack: {
        languages,
        packageManager,
        monorepo: true,
        useMakefiles: false,
        frameworks: [],
        tools: [],
        agents: [],
      },
    });
    expect(shouldShipNvmrc(stack(['typescript'], 'yarn'))).toBe(true);
    expect(shouldShipNvmrc(stack(['typescript'], 'bun'))).toBe(false);
    expect(shouldShipNvmrc(stack(['rust'], 'yarn'))).toBe(false);
    const nodeVersion = BootstrapConfigSchema.shape.stack.shape.nodeVersion;
    expect(nodeVersion.safeParse('24.1.0').success).toBe(true);
    expect(nodeVersion.safeParse('v24').success).toBe(false);
  });
});
