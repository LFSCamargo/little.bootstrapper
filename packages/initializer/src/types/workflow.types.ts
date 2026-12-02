import type {
  AIAgent,
  AdditionalTool,
  ApplicationType,
  Framework,
  Language,
  MarketplaceRuleId,
  PackageManager,
  ProjectDomain,
  ProjectInfo,
  RootLinter,
  UiPackageKind,
  WorkspaceEntry,
} from './stack.types.js';
import type { ArchitectureConfig, TestingConfig } from './architecture.types.js';
import type { McpServerId } from './mcp.types.js';

export interface StackConfig {
  applicationTypes?: ApplicationType[];
  languages: Language[];
  packageManager: PackageManager;
  /** Exact Node.js version for .nvmrc (TypeScript projects not using Bun). */
  nodeVersion?: string;
  monorepo: boolean;
  useMakefiles: boolean;
  linter?: RootLinter;
  prettier?: boolean;
  frameworks: Framework[];
  tools: AdditionalTool[];
  agents: AIAgent[];
  mcps?: McpServerId[];
  domains?: ProjectDomain[];
  rules?: MarketplaceRuleId[];
}

export interface BootstrapConfig {
  version: string;
  project: ProjectInfo;
  stack: StackConfig;
  workspace: {
    apps: WorkspaceEntry[];
    packages: WorkspaceEntry[];
  };
  architecture: ArchitectureConfig;
  testing?: TestingConfig;
}

export interface AuditedPackageVersion {
  name: string;
  version: string;
  auditedAt: string;
  status: 'audited';
  cveCount: 0;
}

export interface DetectedSetup {
  hasBootstrapConfig: boolean;
  frameworks: Framework[];
  workspace: BootstrapConfig['workspace'];
  monorepo: boolean;
  packageManager: PackageManager | null;
  languages: Language[];
  agents: AIAgent[];
  tools: AdditionalTool[];
  missingTools: AdditionalTool[];
  missingAgents: AIAgent[];
  rulesPresent: string[];
  rulesMissing: string[];
  uiPackagesPresent: UiPackageKind[];
  hasSecurityConfigs: boolean;
  hasCommitHooks: boolean;
  hasMcpConfig: boolean;
  mcpsConfigured: string[];
}

export interface VersionAuditItem {
  file: string;
  packageName: string;
  currentVersion: string;
  recommendedVersion: string;
  isPinned: boolean;
  needsUpdate: boolean;
  status: 'ok' | 'unpinned' | 'outdated' | 'vulnerable' | 'unknown';
  advisory?: string;
}
