<p align="center">
  <img src="./apps/web/public/images/logo.png" alt="little.bootstrapper logo" width="140" />
</p>

<h1 align="center">little.bootstrapper</h1>

<p align="center">
  <strong>Start every project with the architecture, guardrails and AI-agent setup it deserves.</strong><br />
  One interactive CLI that scaffolds a polyglot Nx monorepo and gives Claude, Codex, Cursor, Open Code and Antigravity the same rules, skills and MCPs.
</p>

<p align="center">
  <a href="https://github.com/LFSCamargo/little.bootstrapper/releases"><img alt="Release" src="https://img.shields.io/github/v/release/LFSCamargo/little.bootstrapper?style=flat-square&color=7c3aed" /></a>
  <a href="https://github.com/LFSCamargo/little.bootstrapper/actions/workflows/release.yml"><img alt="Release workflow" src="https://img.shields.io/github/actions/workflow/status/LFSCamargo/little.bootstrapper/release.yml?style=flat-square&label=release" /></a>
  <a href="https://github.com/LFSCamargo/little.bootstrapper/actions/workflows/pr-validation.yml"><img alt="PR validation" src="https://img.shields.io/github/actions/workflow/status/LFSCamargo/little.bootstrapper/pr-validation.yml?style=flat-square&label=checks" /></a>
  <img alt="Node" src="https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white" />
</p>

<p align="center">
  <a href="#-install">Install</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-commands">Commands</a> ·
  <a href="#-supported-stacks">Stacks</a> ·
  <a href="#%EF%B8%8F-development">Development</a>
</p>

````````````text
                     `. ___
                    __,' __`.                _..----....____
        __...--.'``;.   ,.   ;``--..__     .'    ,-._    _.-'
  _..-''-------'   `'   `'   `'     O ``-''._   (,;') _,'
,'________________                          \`-._`-','
 `._              ```````````------...___   '-.._'-:
    ```--.._      ,.                     ````--...__\-.
            `.--. `-`                       ____    |  |`
              `. `.                       ,'`````.  ;  ;`
                `._`.        __________   `.      \'__/`
                   `-:._____/______/___/____`.     \  `
                               |       `._    `.    \
                               `._________`-.   `.   `.___
                                             SSt  `------'`
````````````

> **Good news, everyone!** Your next repo ships with pinned, audited dependencies, enforced architecture boundaries, separated UI packages, and one canonical AI context that every coding agent reads.

---

## 📦 Install

`little-bootstrapper` is published to **GitHub Packages** as [`@lfscamargo/little.bootstrapper`](https://github.com/LFSCamargo/little.bootstrapper/pkgs/npm/little.bootstrapper).

GitHub Packages needs a token even for public packages. Create a [personal access token](https://github.com/settings/tokens) with the `read:packages` scope, then point the `@lfscamargo` scope at GitHub:

```bash
# ~/.npmrc
@lfscamargo:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
```

```bash
npm install -g @lfscamargo/little.bootstrapper
little-bootstrapper --help
```

Requires **Node.js 20+**.

## 🚀 Quick start

```bash
# Interactive wizard: app types → languages → frameworks → architecture → preview
little-bootstrapper init

# Headless / CI
little-bootstrapper init --yes --name orbit --app-types cli,web,backend \
  --languages typescript,golang --frameworks ink,nextjs,chi

# Preview without writing anything
little-bootstrapper init --dry-run --languages typescript --frameworks hono,nextjs

# Bring an existing repo in line
little-bootstrapper normalize --check --dir ../orbit
```

## ✨ Features

|                                    |                                                                                                                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🤖 **One AI context, five agents** | Canonical rules and skills live in `.ai/` and are bridged to `AGENTS.md`, `CLAUDE.md` and small pointer files in `.claude/`, `.cursor/`, `.agents/`, `.codex/` and `.opencode/` that point back at `.ai/`, so every agent follows the same playbook. |
| 🧭 **Application-type wizard**     | Pick CLI, Web, Desktop, Backend or Mobile first; the framework list and workspace kinds narrow to match.                                                                      |
| 🧱 **Separated UI packages**       | CLI apps always get `packages/ui-cli` (Ink + `@inkjs/ui`) and web apps get `packages/ui-web` (shadcn + Aceternity). Apps import them instead of growing their own components. |
| 🏛️ **Architecture you choose**     | Six architecture patterns, per-workspace file naming, three test layouts, a live folder preview, and Nx boundaries enforced from day one.                                     |
| 🔒 **Pinned and audited**          | Every dependency is an exact, audited version. `update` flags unpinned ranges and known CVEs; `.opengrep.yml` and `.gitleaks.toml` come preconfigured.                        |
| 🛡️ **Verified MCP marketplace**    | 26 vetted MCP servers with stack-based recommendations and generated `mcp.json` + `.env.example`.                                                                             |
| ✅ **Quality gate in CI**          | `validate` enforces pinned deps, AI rules, boundaries, test placement and anti-patterns, and is wired into PR validation.                                                     |
| 🦀 **Native toolchains**           | Go and Rust backends, Tauri v2 desktop apps, rustfmt + clippy, `.nvmrc` for Node projects, shared contracts across languages.                                                 |

## 🧰 Commands

| Command           | What it does                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| `init`            | Interactive (or `--yes`) wizard that scaffolds a new monorepo.                                                   |
| `generate <name>` | Adds a module that follows your saved `bootstrap.config.json` conventions.                                       |
| `normalize`       | Detects what an existing repo has and adds missing agent instructions, rules, skills, MCPs and security configs. |
| `rules`           | Searchable marketplace of 28 framework, language and domain rules.                                               |
| `mcps`            | Searchable marketplace of verified MCP servers (`--recommend` matches your stack).                               |
| `update`          | Audits every `package.json` against the audited versions registry and pins safely.                               |
| `validate`        | Runs the pattern gate used in CI.                                                                                |

Run `little-bootstrapper --help` for every flag.

## 🧩 Supported stacks

| Application type | Options                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| **CLI**          | Ink (React for the terminal) + `packages/ui-cli`                             |
| **Web**          | Next.js, React + Vite, Nuxt + `packages/ui-web`                              |
| **Desktop**      | Tauri v2 (React + Vite frontend, Rust `src-tauri`)                           |
| **Backend**      | TypeScript (Hono, Elysia, …), Go (Chi, Gin, Echo, Fiber), Rust (Axum, Hyper) |
| **Contracts**    | Shared TypeScript/Zod and Rust serde DTOs, Solidity                          |
| **Mobile**       | Planned. React Native and Lynx are rejected until full templates land.       |

Package managers: Yarn 4, npm, pnpm, Bun. Tests: Vitest with a configurable coverage gate.

<details>
<summary><strong>What a generated project looks like</strong></summary>

```text
orbit/
├── apps/
│   ├── cli/          # Ink CLI, imports @orbit/ui-cli
│   ├── web/          # Next.js app, imports @orbit/ui-web
│   └── api/          # Backend serving /health
├── packages/
│   ├── ui-cli/       # Shared terminal components
│   ├── ui-web/       # Shared web components
│   └── contracts/    # Shared DTOs / schemas
├── .ai/              # Canonical rules & skills for every agent
├── AGENTS.md  CLAUDE.md  .claude/  .cursor/  .agents/  .codex/  .opencode/
├── mcp.json  .opengrep.yml  .gitleaks.toml
├── bootstrap.config.json
└── nx.json
```

</details>

## 🛠️ Development

This repo is itself an Nx + Yarn 4 monorepo.

```bash
yarn install
yarn build
yarn test:unit && yarn test:integration && yarn test:e2e
yarn cli              # run the CLI from source
yarn install:local    # put little-bootstrapper in ~/.local/bin
yarn dev:web          # landing & docs site
```

| Path                   | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `packages/initializer` | The CLI (`@lfscamargo/little.bootstrapper`)               |
| `packages/ui-cli`      | Ink components used by the CLI (bundled into the release) |
| `packages/ui-web`      | shadcn + Aceternity components for the site               |
| `apps/web`             | Next.js landing & docs page                               |

Opt-in heavy suites: `NATIVE_TOOLCHAIN_TESTS=1` (Go/Rust compile + live HTTP) and `PACKAGE_MANAGER_TESTS=1` (real installs with every package manager).

### Releasing

Bump `packages/initializer/package.json`, add a section to [`packages/initializer/CHANGELOG.md`](./packages/initializer/CHANGELOG.md), then push a matching `vX.Y.Z` tag. The [release workflow](./.github/workflows/release.yml) tests, bundles and publishes to GitHub Packages, then creates the GitHub release.

## 🤝 Contributing

Contributions are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) for commit conventions and the quality gate, and [docs/AI-PATTERNS.md](./docs/AI-PATTERNS.md) for how the AI context is kept lean.

---

```text
      _
     ( )
      H
      H
     _H_
  .-'-.-'-.
 /         \
|           |
|   .-------'._
|  / /  '.' '. \
|  \ \ @   @ / /
|   '---------'
|    _______|
|  .'-+-+-+|
|  '.-+-+-+|         Silver Saks
|    """""" |
'-.__   __.-'
     """
```

<p align="center"><em>"Bite my shiny metal scaffold!"</em></p>
