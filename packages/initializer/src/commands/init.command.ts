import path from 'node:path';
import type { ApplicationType, BootstrapConfig } from '../types/index.js';
import {
  ADDITIONAL_TOOLS,
  AI_AGENTS,
  APPLICATION_TYPES,
  describeNodeLookup,
  lookupNodeVersion,
  normalizeNodeVersionInput,
  DEFAULT_VERIFIED_MCPS,
  defaultWorkspaces,
  LANGUAGES,
  recommendedFrameworks,
} from '../modules/catalog/index.js';
import {
  validateInitialization,
  requireEmptyDestination,
} from '../modules/generators/initialization-safety.js';
import { generateProject } from '../modules/generators/index.js';
import {
  BootstrapConfigSchema,
  InitCommandArgsSchema,
  formatZodError,
} from '../modules/validation/index.js';
import { BENDER_MASCOT_ASCII } from '../assets/ascii/index.js';
import { withResolvedFileNaming } from '../modules/architecture/index.js';
import { getFlagValue, hasFlag, type ParsedArgs } from './args.js';

export async function runInitCommand(
  parsed: ParsedArgs,
): Promise<{ handled: boolean; exitCode: number }> {
  const { rawArgs, cwd } = parsed;
  if (!hasFlag(rawArgs, '--yes', '--dry-run')) {
    return { handled: false, exitCode: 0 };
  }

  const rawName = getFlagValue(rawArgs, '--name') ?? 'planet-express-app';
  const outFlag = getFlagValue(rawArgs, '--out');
  const rawLanguages = (getFlagValue(rawArgs, '--languages') ?? 'typescript')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const appTypesRaw = getFlagValue(rawArgs, '--app-types');
  const rawAppTypes = appTypesRaw
    ? appTypesRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;
  const appTypeIds = rawAppTypes?.filter((id): id is ApplicationType =>
    APPLICATION_TYPES.some((type) => type.id === id),
  );
  const rawPm = getFlagValue(rawArgs, '--pm') ?? 'yarn';
  const nodeFlag = getFlagValue(rawArgs, '--node');
  let nodeVersion: string | undefined;
  if (nodeFlag) {
    const lookup = await lookupNodeVersion(nodeFlag);
    const normalized = normalizeNodeVersionInput(nodeFlag);
    if (lookup.status === 'found') {
      nodeVersion = lookup.version;
      if (!lookup.lts) console.warn(describeNodeLookup(lookup));
    } else if (lookup.status === 'unverified' && normalized?.split('.').length === 3) {
      console.warn(`${describeNodeLookup(lookup)} Using v${normalized} as given.`);
      nodeVersion = normalized;
    } else {
      console.error(
        lookup.status === 'unverified'
          ? `${describeNodeLookup(lookup)} Pass an exact version (e.g. 24.1.0) to use it offline.`
          : describeNodeLookup(lookup),
      );
      return { handled: true, exitCode: 1 };
    }
  }
  const rawLinter = getFlagValue(rawArgs, '--linter') ?? 'eslint';
  const rawFrameworks = (
    getFlagValue(rawArgs, '--frameworks') ??
    recommendedFrameworks(
      rawLanguages.flatMap((id) =>
        LANGUAGES.filter((language) => language.id === id).map((language) => language.id),
      ),
      appTypeIds,
    ).join(',')
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const mcpsRaw = getFlagValue(rawArgs, '--mcps');
  const rawMcps = mcpsRaw
    ? mcpsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_VERIFIED_MCPS;
  const domainsRaw = getFlagValue(rawArgs, '--domains');
  const rawDomains = domainsRaw
    ? domainsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['general'];
  const rulesRaw = getFlagValue(rawArgs, '--rules');
  const rawRules = rulesRaw
    ? rulesRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;
  const coverageEnabled = !hasFlag(rawArgs, '--no-coverage');
  const rawCoverageThreshold = getFlagValue(rawArgs, '--coverage-threshold');

  const validated = InitCommandArgsSchema.safeParse({
    name: rawName,
    description: getFlagValue(rawArgs, '--description') ?? 'Bootstrapped with little.bootstrapper',
    author: getFlagValue(rawArgs, '--author') ?? 'fry',
    codeowners: !hasFlag(rawArgs, '--no-codeowners'),
    monorepo: !hasFlag(rawArgs, '--no-monorepo'),
    ...(rawAppTypes ? { applicationTypes: rawAppTypes } : {}),
    languages: rawLanguages,
    packageManager: rawPm,
    ...(nodeVersion ? { nodeVersion } : {}),
    linter: rawLinter,
    ...(getFlagValue(rawArgs, '--file-naming')
      ? { fileNaming: getFlagValue(rawArgs, '--file-naming') }
      : {}),
    prettier: true,
    frameworks: rawFrameworks,
    mcps: rawMcps,
    domains: rawDomains,
    ...(rawRules ? { rules: rawRules } : {}),
    coverageEnabled,
    ...(rawCoverageThreshold !== undefined ? { coverageThreshold: rawCoverageThreshold } : {}),
    outDir: outFlag ? path.resolve(cwd, outFlag) : path.join(cwd, rawName),
  });

  if (!validated.success) {
    console.error('Invalid arguments for `init`:');
    console.error(formatZodError(validated.error));
    return { handled: true, exitCode: 1 };
  }

  const args = validated.data;
  const config: BootstrapConfig = BootstrapConfigSchema.parse({
    version: '1.0.0',
    project: {
      name: args.name,
      description: args.description,
      author: args.author,
      codeowners: args.codeowners,
    },
    stack: {
      ...(args.applicationTypes ? { applicationTypes: args.applicationTypes } : {}),
      languages: args.languages,
      packageManager: args.packageManager,
      ...(args.nodeVersion ? { nodeVersion: args.nodeVersion } : {}),
      monorepo: args.monorepo,
      useMakefiles: false,
      linter: args.linter ?? 'eslint',
      prettier: args.prettier ?? true,
      frameworks: args.frameworks,
      tools: ADDITIONAL_TOOLS.map((t) => t.id),
      agents: AI_AGENTS.map((a) => a.id),
      mcps: args.mcps,
      domains: args.domains ?? ['general'],
      ...(args.rules ? { rules: args.rules } : {}),
    },
    workspace: (() => {
      const planned = defaultWorkspaces(
        args.languages,
        args.frameworks,
        args.packageManager,
        args.applicationTypes,
      );
      return {
        apps: withResolvedFileNaming(planned.apps, args.fileNaming),
        packages: withResolvedFileNaming(planned.packages, args.fileNaming),
      };
    })(),
    architecture: {
      pattern: 'modular',
      folderOrganization: 'module-based',
      fileNaming: args.fileNaming ?? 'kebab-case',
      testOrganization: 'dedicated-tests',
      strictBoundaries: true,
      pathAliases: true,
      barrelExports: true,
      exampleModule: true,
    },
    testing: {
      coverage: {
        enabled: args.coverageEnabled,
        threshold: args.coverageThreshold,
      },
    },
  });

  if (hasFlag(rawArgs, '--dry-run')) {
    validateInitialization(config);
    await requireEmptyDestination(args.outDir);
    console.log(JSON.stringify({ targetDir: args.outDir, ...config }, null, 2));
    return { handled: true, exitCode: 0 };
  }
  const res = await generateProject(args.outDir, config);
  console.log(BENDER_MASCOT_ASCII);
  const coverageSummary = args.coverageEnabled
    ? `enabled (${args.coverageThreshold}%)`
    : 'disabled';
  console.log(
    `Good news, everyone! Initialized "${args.name}" (${res.filesCreated.length} files, UI packages: ${res.uiPackagesCreated.join(', ')}, MCPs: ${args.mcps.join(', ')}, coverage: ${coverageSummary}) at ${res.targetDir}`,
  );
  return { handled: true, exitCode: 0 };
}
