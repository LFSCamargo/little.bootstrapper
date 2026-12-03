import type {
  AIAgent,
  AdditionalTool,
  ApplicationType,
  Framework,
  Language,
  PackageManager,
  RootLinter,
  WorkspaceKind,
} from '../../types/index.js';

export interface CatalogItem<T extends string = string> {
  id: T;
  label: string;
  description: string;
  category?: string;
  language?: Language;
  requiresPackageManager?: PackageManager;
  url?: string;
}

export const PACKAGE_MANAGERS: CatalogItem<PackageManager>[] = [
  { id: 'yarn', label: 'Yarn', description: 'Fast, reliable, and secure dependency management' },
  { id: 'npm', label: 'NPM', description: 'Default Node.js package manager' },
  { id: 'pnpm', label: 'PNPM', description: 'Fast, disk space efficient package manager' },
  { id: 'bun', label: 'Bun', description: 'All-in-one JavaScript runtime & package manager' },
];

export const ROOT_LINTERS: CatalogItem<RootLinter>[] = [
  {
    id: 'eslint',
    label: 'ESLint (Root Only)',
    description: 'Flat-config eslint.config.mjs at repository root',
  },
  {
    id: 'biome',
    label: 'Biome (Root Only)',
    description: 'Single biome.json linter config at repository root',
  },
  {
    id: 'oxlint',
    label: 'Oxlint (Root Only)',
    description: 'Ultra-fast .oxlintrc.json linter config at repository root',
  },
  {
    id: 'none',
    label: 'None',
    description: 'Skip root linter (Prettier formatting still enabled at root by default)',
  },
];

export const APPLICATION_TYPES: CatalogItem<ApplicationType>[] = [
  { id: 'cli', label: 'CLI', description: 'Command-line tools and terminal UIs (Ink)' },
  {
    id: 'mobile',
    label: 'Mobile',
    description: 'Mobile styling & rules (React Native / Lynx templates not yet implemented)',
  },
  { id: 'web', label: 'Web', description: 'Web apps, design systems, CSS & browser e2e' },
  { id: 'desktop', label: 'Desktop', description: 'Cross-platform desktop apps (Tauri)' },
  { id: 'backend', label: 'Backend', description: 'HTTP APIs, services & ORMs' },
];

export const DEFAULT_APPLICATION_TYPES: ApplicationType[] = ['cli', 'web', 'backend'];

/**
 * Which application types a framework category serves. Categories that are not listed
 * (Testing, Lint/Format, smart contracts) stay available for every selection.
 */
const CATEGORY_APPLICATION_TYPES: Record<string, ApplicationType[]> = {
  'App / CLI': ['cli'],
  Web: ['web'],
  Desktop: ['desktop'],
  Mobile: ['mobile'],
  'Mobile CSS': ['mobile'],
  'Web DS': ['web', 'desktop'],
  'Marketing DS': ['web', 'desktop'],
  CSS: ['web', 'desktop'],
  Animations: ['web', 'desktop', 'mobile'],
  'REST API': ['backend'],
  'Go REST API': ['backend'],
  'Rust REST API': ['backend'],
  'ORM/ODM': ['backend'],
};

/** Keep frameworks relevant to the selected application types (all when none selected). */
export function filterFrameworksByApplicationTypes<T extends { id: string; category?: string }>(
  frameworks: T[],
  applicationTypes: readonly ApplicationType[] | undefined,
): T[] {
  if (!applicationTypes?.length) return frameworks;
  return frameworks.filter((fw) => {
    const types = fw.category ? CATEGORY_APPLICATION_TYPES[fw.category] : undefined;
    return !types || types.some((type) => applicationTypes.includes(type));
  });
}

const APP_WORKSPACE_KINDS = new Set<WorkspaceKind>(['backend', 'web', 'cli', 'mobile', 'desktop']);

/** Application workspace kinds must match a selected application type; packages always pass. */
export function isWorkspaceKindAllowed(
  kind: WorkspaceKind,
  applicationTypes: readonly ApplicationType[] | undefined,
): boolean {
  if (!applicationTypes?.length || !APP_WORKSPACE_KINDS.has(kind)) return true;
  return applicationTypes.includes(kind as ApplicationType);
}

export const WORKSPACE_KINDS: CatalogItem<WorkspaceKind>[] = [
  {
    id: 'backend',
    label: 'Backend Service / API',
    description: 'HTTP service scaffolded with a typed GET /health endpoint',
  },
  {
    id: 'web',
    label: 'Web Application',
    description: 'Frontend web sample app consuming shared contracts & API health',
  },
  {
    id: 'contracts',
    label: 'Shared Contracts',
    description: 'Shared Zod schemas & TypeScript contracts consumed by apps',
  },
  {
    id: 'library',
    label: 'Shared Library',
    description: 'Reusable domain package with clean exports & unit test',
  },
  {
    id: 'cli',
    label: 'CLI Tool',
    description: 'Command-line application or terminal UI package',
  },
  {
    id: 'mobile',
    label: 'Mobile App',
    description: 'Cross-platform mobile application workspace',
  },
  {
    id: 'desktop',
    label: 'Desktop App',
    description: 'Tauri v2 desktop shell with a React + Vite frontend',
  },
];

export const LANGUAGES: CatalogItem<Language>[] = [
  {
    id: 'typescript',
    label: 'TypeScript',
    description: 'Typed JavaScript for web, APIs, CLI, and mobile',
  },
  { id: 'golang', label: 'Go (Golang)', description: 'Fast, compiled backend services and CLIs' },
  {
    id: 'rust',
    label: 'Rust',
    description: 'Systems programming, high-perf APIs, and smart contracts',
  },
  { id: 'solidity', label: 'Solidity', description: 'EVM smart contract development' },
];

export const AI_AGENTS: CatalogItem<AIAgent>[] = [
  {
    id: 'opencode',
    label: 'Open Code',
    description: 'AGENTS.md + opencode.json (.ai/rules) + .opencode/skills pointers',
  },
  {
    id: 'antigravity',
    label: 'Antigravity',
    description: '.agents/rules + .agents/skills pointers to .ai/',
  },
  {
    id: 'claude',
    label: 'Claude',
    description: 'CLAUDE.md + .claude/rules + .claude/skills pointers to .ai/',
  },
  {
    id: 'codex',
    label: 'Codex',
    description: 'AGENTS.md + .codex/skills + .agents/skills pointers',
  },
  {
    id: 'cursor',
    label: 'Cursor',
    description: '.cursor/rules/*.mdc + .cursor/skills pointers to .ai/',
  },
];

export const FRAMEWORKS: CatalogItem<Framework>[] = [
  // TypeScript — Apps & UI
  {
    id: 'ink',
    label: 'Ink',
    description: 'React framework for building CLIs',
    category: 'App / CLI',
    language: 'typescript',
  },
  {
    id: 'nextjs',
    label: 'Next.js',
    description: 'React framework for web applications',
    category: 'Web',
    language: 'typescript',
  },
  {
    id: 'react-vite',
    label: 'React Vite',
    description: 'Simple barebones React + Vite setup',
    category: 'Web',
    language: 'typescript',
  },
  {
    id: 'nuxtjs',
    label: 'Nuxt.js',
    description: 'Vue framework for building websites',
    category: 'Web',
    language: 'typescript',
  },
  {
    id: 'tauri',
    label: 'Tauri',
    description: 'Rust & React desktop apps',
    category: 'Desktop',
    language: 'typescript',
  },
  {
    id: 'react-native',
    label: 'React Native',
    description: 'Mobile applications',
    category: 'Mobile',
    language: 'typescript',
  },
  {
    id: 'lynx',
    label: 'Lynx',
    description: 'Mobile applications and more',
    category: 'Mobile',
    language: 'typescript',
  },

  // TypeScript — REST APIs
  {
    id: 'elysia',
    label: 'Elysia',
    description: 'REST API framework (Bun only)',
    category: 'REST API',
    language: 'typescript',
    requiresPackageManager: 'bun',
  },
  {
    id: 'express',
    label: 'Express',
    description: 'Minimalist REST API framework',
    category: 'REST API',
    language: 'typescript',
  },
  {
    id: 'koa',
    label: 'Koa',
    description: 'Expressive middleware REST API framework',
    category: 'REST API',
    language: 'typescript',
  },
  {
    id: 'fastify',
    label: 'Fastify',
    description: 'Fast and low overhead web framework',
    category: 'REST API',
    language: 'typescript',
  },
  {
    id: 'hono',
    label: 'Hono',
    description: 'Ultrafast edge-ready REST API framework',
    category: 'REST API',
    language: 'typescript',
  },

  // TypeScript — Testing
  {
    id: 'vitest',
    label: 'Vitest',
    description: 'Next generation test runner',
    category: 'Testing',
    language: 'typescript',
  },
  {
    id: 'jest',
    label: 'Jest',
    description: 'Delightful JavaScript testing',
    category: 'Testing',
    language: 'typescript',
  },
  {
    id: 'playwright',
    label: 'Playwright',
    description: 'E2E headless browser testing suite',
    category: 'Testing',
    language: 'typescript',
  },

  // TypeScript — Linting & Formatting
  {
    id: 'eslint',
    label: 'ESLint',
    description: 'Pluggable JavaScript/TypeScript linter',
    category: 'Lint/Format',
    language: 'typescript',
  },
  {
    id: 'biome',
    label: 'Biome',
    description: 'Fast unified linter & formatter',
    category: 'Lint/Format',
    language: 'typescript',
  },
  {
    id: 'oxc',
    label: 'OXC',
    description: 'High-performance oxidation linter',
    category: 'Lint/Format',
    language: 'typescript',
  },
  {
    id: 'prettier',
    label: 'Prettier',
    description: 'Opinionated code formatter',
    category: 'Lint/Format',
    language: 'typescript',
  },

  // TypeScript — ORMs / ODMs
  {
    id: 'kysely',
    label: 'Kysely',
    description: 'Type-safe SQL query builder',
    category: 'ORM/ODM',
    language: 'typescript',
  },
  {
    id: 'drizzle',
    label: 'Drizzle',
    description: 'TypeScript SQL ORM',
    category: 'ORM/ODM',
    language: 'typescript',
  },
  {
    id: 'typeorm',
    label: 'TypeORM',
    description: 'Typesafe ORM for SQL / NoSQL',
    category: 'ORM/ODM',
    language: 'typescript',
  },
  {
    id: 'mongoose',
    label: 'Mongoose',
    description: 'MongoDB object modeling (ODM)',
    category: 'ORM/ODM',
    language: 'typescript',
  },

  // Web Marketing Design Systems
  {
    id: 'aceternity-ui',
    label: 'Aceternity UI',
    description: 'Marketing UI components (Pro keys via .env)',
    category: 'Marketing DS',
    language: 'typescript',
  },
  {
    id: 'inspira-ui',
    label: 'Inspira UI',
    description: 'Vue/Web marketing & design system components',
    category: 'Marketing DS',
    language: 'typescript',
  },
  {
    id: 'magic-ui',
    label: 'Magic UI',
    description: 'Animated marketing design system components',
    category: 'Marketing DS',
    language: 'typescript',
  },

  // Web Design Systems
  {
    id: 'shadcn',
    label: 'ShadCN',
    description: 'Accessible composable React UI components',
    category: 'Web DS',
    language: 'typescript',
  },
  {
    id: 'park-ui',
    label: 'Park UI',
    description: 'Multi-framework design system components',
    category: 'Web DS',
    language: 'typescript',
  },

  // Animations
  {
    id: 'framer-motion',
    label: 'Framer Motion',
    description: 'React web animations',
    category: 'Animations',
    language: 'typescript',
  },
  {
    id: 'motion',
    label: 'Motion & Motion AI',
    description: 'React & Vue web animations',
    category: 'Animations',
    language: 'typescript',
  },

  // Mobile CSS
  {
    id: 'nativewind',
    label: 'NativeWind',
    description: 'Tailwind CSS for React Native',
    category: 'Mobile CSS',
    language: 'typescript',
  },
  {
    id: 'stylesheets',
    label: 'StyleSheets',
    description: 'React Native built-in StyleSheet API',
    category: 'Mobile CSS',
    language: 'typescript',
  },
  {
    id: 'uniwind',
    label: 'UniWind',
    description: 'Universal Tailwind bindings for mobile',
    category: 'Mobile CSS',
    language: 'typescript',
  },
  {
    id: 'unistyles',
    label: 'UniStyles',
    description: 'High-performance cross-platform mobile styles',
    category: 'Mobile CSS',
    language: 'typescript',
  },
  {
    id: 'tamagui',
    label: 'Tamagui',
    description: 'Universal React Native + Web UI & styling',
    category: 'Mobile CSS',
    language: 'typescript',
  },

  // CSS
  {
    id: 'tailwindcss',
    label: 'TailwindCSS',
    description: 'Utility-first CSS framework',
    category: 'CSS',
    language: 'typescript',
  },
  {
    id: 'stylex',
    label: 'StyleX',
    description: 'Atomic CSS-in-JS by Meta',
    category: 'CSS',
    language: 'typescript',
  },
  {
    id: 'styled-components',
    label: 'Styled Components',
    description: 'CSS-in-JS component styling',
    category: 'CSS',
    language: 'typescript',
  },
  {
    id: 'sass',
    label: 'Sass',
    description: 'CSS with superpowers',
    category: 'CSS',
    language: 'typescript',
  },
  {
    id: 'pure-css',
    label: 'Pure CSS',
    description: 'Zero-runtime standard CSS',
    category: 'CSS',
    language: 'typescript',
  },

  // GoLang
  {
    id: 'fiber',
    label: 'Fiber',
    description: 'Express-inspired Go REST API framework',
    category: 'Go REST API',
    language: 'golang',
  },
  {
    id: 'gin',
    label: 'Gin',
    description: 'High-performance Go HTTP web framework',
    category: 'Go REST API',
    language: 'golang',
  },
  {
    id: 'chi',
    label: 'Chi',
    description: 'Lightweight idiomatic Go router',
    category: 'Go REST API',
    language: 'golang',
  },
  {
    id: 'echo',
    label: 'Echo',
    description: 'Minimalist Go REST API framework',
    category: 'Go REST API',
    language: 'golang',
  },

  // Rust
  {
    id: 'anchor',
    label: 'Anchor',
    description: 'Solana smart contracts framework',
    category: 'Rust Smart Contracts',
    language: 'rust',
  },
  {
    id: 'soroban-sdk',
    label: 'SorobanSDK',
    description: 'Stellar smart contracts SDK',
    category: 'Rust Smart Contracts',
    language: 'rust',
  },
  {
    id: 'near-sdk',
    label: 'NearSDK',
    description: 'Near smart contracts SDK',
    category: 'Rust Smart Contracts',
    language: 'rust',
  },
  {
    id: 'stylus-sdk',
    label: 'StylusSDK',
    description: 'Arbitrum EVM smart contracts SDK',
    category: 'Rust Smart Contracts',
    language: 'rust',
  },
  {
    id: 'axum',
    label: 'Axum',
    description: 'Ergonomic Rust REST API framework',
    category: 'Rust REST API',
    language: 'rust',
  },
  {
    id: 'hyper',
    label: 'Hyper',
    description: 'Fast low-level Rust HTTP framework',
    category: 'Rust REST API',
    language: 'rust',
  },

  // Solidity
  {
    id: 'foundry',
    label: 'Foundry',
    description: 'Blazing fast Rust-based Solidity toolkit',
    category: 'Solidity',
    language: 'solidity',
  },
  {
    id: 'hardhat',
    label: 'Hardhat',
    description: 'Ethereum development environment',
    category: 'Solidity',
    language: 'solidity',
  },
];

export const ADDITIONAL_TOOLS: CatalogItem<AdditionalTool>[] = [
  {
    id: 'ai-memory',
    label: 'AI Memory',
    description: 'Persistent cross-session memory for AI agents',
    url: 'https://github.com/akitaonrails/ai-memory',
  },
  {
    id: 'commitlint-husky-prettier',
    label: 'CommitLint + Husky + Prettier',
    description: 'Conventional commits, git hooks, and code formatting',
  },
  {
    id: 'security-checker',
    label: 'Security Checker (OpenGrep + GitLeaks)',
    description: 'Static security analysis and secret scanning',
  },
  {
    id: 'spaghetti-checker',
    label: 'Spaghetti Checker (arborist-metrics)',
    description: 'Codebase complexity and spaghetti detection',
    url: 'https://github.com/StrangeDaysTech/arborist-metrics',
  },
  {
    id: 'complexity-checker',
    label: 'O(1) Complexity Checker',
    description: 'Flags high algorithmic time/space complexity hotspots',
  },
  {
    id: 'n-plus-one-checker',
    label: 'N+1 SQL Queries Checker',
    description: 'Analyzes execution layers to catch N+1 SQL query smells',
  },
  {
    id: 'commit-separately',
    label: 'Commit Separately Skill',
    description: 'Splits working tree changes into clean, logical PR commits',
  },
  {
    id: 'financial-audit',
    label: 'Financial Audit Skill',
    description: 'Scans for float money bugs, missing idempotency keys & mutable ledgers',
  },
  {
    id: 'docs-pruner',
    label: 'Docs Pruner (Anti-Doc-Sprawl)',
    description: 'Audits markdown files to eliminate doc sprawl and bloated AI rules',
  },
  {
    id: 'nx-workspace-audit',
    label: 'NX Workspace Audit Skill',
    description: 'Audits NX boundaries, project.json targets & cross-package imports',
  },
  {
    id: 'playwright-e2e-author',
    label: 'Playwright E2E Author Skill',
    description: 'Writes flake-free Playwright E2E specs with accessible locators',
  },
  {
    id: 'mcp-security-audit',
    label: 'MCP Security Audit Skill',
    description: 'Audits mcp.json for verified servers, read-only scopes & zero secrets',
  },
];

export const PROJECT_DOMAINS = [
  {
    id: 'general',
    label: 'General Software',
    description: 'Standard web, API, CLI, or mobile apps',
  },
  {
    id: 'financial',
    label: 'Financial / FinTech / Ledger',
    description: 'Strict decimal/minor-unit money, double-entry ledger, idempotency & PCI rules',
  },
  {
    id: 'web3',
    label: 'Web3 / Smart Contracts',
    description: 'On-chain protocols, CEI, fuzzing & oracle rules',
  },
  {
    id: 'saas',
    label: 'SaaS / Multi-Tenant',
    description: 'Tenant isolation, auth & API boundary rules',
  },
  {
    id: 'devtools',
    label: 'Developer Tools / CLI',
    description: 'Terminal ergonomics, Ink & modular CLI rules',
  },
] as const;

export function getCompatibleFrameworks(
  languages: Language[],
  packageManager: PackageManager,
): CatalogItem<Framework>[] {
  return FRAMEWORKS.filter((fw) => {
    if (fw.language && !languages.includes(fw.language)) {
      return false;
    }
    if (fw.requiresPackageManager && fw.requiresPackageManager !== packageManager) {
      return false;
    }
    return true;
  });
}

const BACKEND_FW_IDS = new Set<Framework>([
  'hono',
  'express',
  'fastify',
  'koa',
  'elysia',
  'fiber',
  'gin',
  'chi',
  'echo',
  'axum',
  'hyper',
]);

const WEB_FW_IDS = new Set<Framework>(['nextjs', 'react-vite', 'nuxtjs']);
const DESKTOP_FW_IDS = new Set<Framework>(['tauri']);
const MOBILE_FW_IDS = new Set<Framework>(['react-native', 'lynx']);
const CLI_FW_IDS = new Set<Framework>(['ink']);
const LIBRARY_FW_IDS = new Set<Framework>([
  'vitest',
  'jest',
  'drizzle',
  'kysely',
  'typeorm',
  'mongoose',
  'anchor',
  'soroban-sdk',
  'near-sdk',
  'stylus-sdk',
  'foundry',
  'hardhat',
]);

export function getFrameworksForWorkspace(
  language: Language,
  packageManager: PackageManager,
  kind?: WorkspaceKind,
): CatalogItem<Framework>[] {
  const compatible = getCompatibleFrameworks([language], packageManager).filter(
    (fw) => fw.category !== 'Lint/Format',
  );
  if (!kind) return compatible;

  let filtered: CatalogItem<Framework>[] = compatible;
  if (kind === 'backend') {
    filtered = compatible.filter((fw) => BACKEND_FW_IDS.has(fw.id));
  } else if (kind === 'web') {
    filtered = compatible.filter((fw) => WEB_FW_IDS.has(fw.id));
  } else if (kind === 'desktop') {
    filtered = compatible.filter((fw) => DESKTOP_FW_IDS.has(fw.id));
  } else if (kind === 'mobile') {
    filtered = compatible.filter((fw) => MOBILE_FW_IDS.has(fw.id));
  } else if (kind === 'cli') {
    filtered = compatible.filter((fw) => CLI_FW_IDS.has(fw.id));
  } else if (kind === 'contracts' || kind === 'library') {
    filtered = compatible.filter(
      (fw) => LIBRARY_FW_IDS.has(fw.id) || (language !== 'typescript' && BACKEND_FW_IDS.has(fw.id)),
    );
  }
  return filtered;
}
