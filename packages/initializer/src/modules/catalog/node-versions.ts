import type { BootstrapConfig } from '../../types/index.js';

export interface NodeVersionOption {
  /** Exact pinned version written to .nvmrc (without the leading "v"). */
  version: string;
  label: string;
  /** Why we recommend it — shown as the option hint in the wizard. */
  reason: string;
}

/**
 * Curated, pinned Node.js recommendations (release data from nodejs.org/dist/index.json and
 * nodejs/Release schedule.json, reviewed 2026-11-29). Keep this short on purpose: only
 * supported LTS lines, newest first. Users can still enter any specific version.
 */
export const NODE_VERSION_OPTIONS: NodeVersionOption[] = [
  {
    version: '26.13.1',
    label: 'Node.js 26 "Lithium" — Active LTS (recommended)',
    reason:
      'Newest LTS line: active fixes & features until Oct 2027, security support until Apr 2029. Best default for new projects.',
  },
  {
    version: '24.22.3',
    label: 'Node.js 24 "Krypton" — Maintenance LTS',
    reason:
      'Security fixes until Apr 2028 and the widest support on hosting platforms, serverless runtimes, and native addons.',
  },
  {
    version: '22.23.5',
    label: 'Node.js 22 "Jod" — Maintenance LTS (legacy)',
    reason:
      'Only if a deploy target still requires 22; reaches end-of-life Apr 2027, so plan an upgrade.',
  },
];

export const DEFAULT_NODE_VERSION = NODE_VERSION_OPTIONS[0]!.version;

export const NODE_DIST_INDEX_URL = 'https://nodejs.org/dist/index.json';

/** .nvmrc only makes sense for TypeScript/Node projects not running on the Bun runtime. */
export function shouldShipNvmrc(config: Pick<BootstrapConfig, 'stack'>): boolean {
  return config.stack.languages.includes('typescript') && config.stack.packageManager !== 'bun';
}

export function resolveNodeVersionForConfig(config: Pick<BootstrapConfig, 'stack'>): string {
  return config.stack.nodeVersion ?? DEFAULT_NODE_VERSION;
}

/** Accepts "24", "24.1", "24.1.0" with an optional "v"; returns the bare form or null. */
export function normalizeNodeVersionInput(input: string): string | null {
  const trimmed = input.trim().replace(/^v/i, '');
  return /^\d{1,3}(\.\d{1,4}){0,2}$/.test(trimmed) ? trimmed : null;
}

export interface NodeDistRelease {
  version: string;
  lts: string | false;
}

export type NodeVersionLookup =
  | { status: 'found'; version: string; lts: string | false; requested: string }
  | { status: 'not-found'; requested: string }
  | { status: 'invalid'; requested: string }
  | { status: 'unverified'; requested: string; error: string };

export type NodeDistFetcher = () => Promise<NodeDistRelease[]>;

export const fetchNodeDistIndex: NodeDistFetcher = async () => {
  const response = await fetch(NODE_DIST_INDEX_URL, {
    signal: AbortSignal.timeout(8000),
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`nodejs.org returned HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error('Unexpected nodejs.org release index format');
  return data.filter(
    (r): r is NodeDistRelease =>
      !!r && typeof r === 'object' && typeof (r as NodeDistRelease).version === 'string',
  );
};

/**
 * Looks a user-entered version up in the official release index.
 * Exact versions must exist; partial versions ("24", "24.1") resolve to the newest matching release.
 */
export async function lookupNodeVersion(
  input: string,
  fetcher: NodeDistFetcher = fetchNodeDistIndex,
): Promise<NodeVersionLookup> {
  const requested = input.trim();
  const normalized = normalizeNodeVersionInput(requested);
  if (!normalized) return { status: 'invalid', requested };
  let releases: NodeDistRelease[];
  try {
    releases = await fetcher();
  } catch (error) {
    return {
      status: 'unverified',
      requested,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  const exact = normalized.split('.').length === 3;
  const match = releases
    .map((r) => ({ ...r, bare: r.version.replace(/^v/, '') }))
    .filter((r) => /^\d+\.\d+\.\d+$/.test(r.bare))
    .filter((r) => (exact ? r.bare === normalized : r.bare.startsWith(`${normalized}.`)))
    .sort((a, b) => compareVersions(b.bare, a.bare))[0];
  return match
    ? { status: 'found', version: match.bare, lts: match.lts, requested }
    : { status: 'not-found', requested };
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

export function describeNodeLookup(result: NodeVersionLookup): string {
  switch (result.status) {
    case 'found':
      return `Found Node.js v${result.version}${result.lts ? ` (LTS "${result.lts}")` : ' (not an LTS release — fine for experiments, avoid for production)'}`;
    case 'not-found':
      return `Node.js "${result.requested}" does not exist on nodejs.org. Check the version and try again.`;
    case 'invalid':
      return `"${result.requested}" is not a version. Use a form like 24, 24.1 or 24.1.0.`;
    case 'unverified':
      return `Could not reach nodejs.org to verify (${result.error}).`;
  }
}
