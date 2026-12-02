# Changelog — `@lfscamargo/little.bootstrapper`

All notable changes to the Planet Express CLI package are tracked here.

## [Unreleased]

### Fixed

- CLI (Ink) apps now always get the separated `packages/ui-cli` package; the generated CLI app depends on it and renders through it.

## [0.1.0] - 2026-12-02

First public release, published to GitHub Packages as `@lfscamargo/little.bootstrapper` with the `little-bootstrapper` binary.

### Changed

- Bumped audited `@tauri-apps/api` to `2.12.5` and added `@tauri-apps/cli` `2.12.6`.
- Switched default Yarn project scaffolding from Yarn v6 RC (`6.0.0-rc.23`) to stable **Yarn v4 (`4.19.0`)**.

### Added

- **Node.js version / `.nvmrc`**: TypeScript projects not on Bun get a `.nvmrc`. The wizard step after the package manager offers three pinned LTS recommendations with the reason for each (26.13.1 Active LTS — default, 24.22.3 Maintenance LTS, 22.23.5 legacy) or a specific version looked up in the nodejs.org release index (partial versions resolve to the newest patch; non-LTS releases warn; offline, an exact version can be confirmed with a second Enter). Stored as `stack.nodeVersion`; `init --yes --node <version>`; generated CI uses `node-version-file: .nvmrc`.
- **Per-workspace file naming**: the wizard's File Naming step now lists every app / package and lets you change each TypeScript (or Solidity) workspace individually. TypeScript defaults to `kebab-case`; Rust and Go are locked to `snake_case` because module files must be valid identifiers. Stored as `fileNaming` on each workspace in `bootstrap.config.json`, validated per language, used by `generate`, and documented in generated README / rules. `init --yes` accepts `--file-naming <convention>` for the TypeScript default.
- **Rust formatter**: projects with Rust crates (Rust workspaces or Tauri `src-tauri`) get a root `rustfmt.toml` (stable-only options, `max_width = 100` to match Prettier), `rust-toolchain.toml` (stable + rustfmt + clippy), Nx `fmt` / `fmt-check` targets per crate, `format:rust` / `format:rust:check` scripts chained into `format` / `format:check`, a pipeline step, and a CI toolchain step with rustfmt. All generated Rust templates are rustfmt-clean.
- `init` wizard now opens with an **application types** step (CLI, Mobile, Web, Desktop, Backend; `--app-types` flag in `--yes` mode, persisted as `stack.applicationTypes`) that narrows the recommended frameworks, the framework list, and the app workspace kinds offered later.
- **Desktop** workspace kind with a real **Tauri v2** template: React + Vite frontend, standalone `src-tauri/` crate (`tauri =2.12.7`, `tauri-build =2.7.6`), least-privilege `core:default` capability, typed `app_info` command with Rust test, `src/desktop-bridge.ts`, and Nx `desktop-dev` / `desktop-build` / `cargo-test` targets. Tauri is no longer rejected as unsupported and moved from the Web to the Desktop kind.

- User-configurable test coverage gate (`enabled` toggle + `0–100%` threshold, default `75%`) across interactive `init` wizard, `--no-coverage` / `--coverage-threshold <n>` CLI flags, Zod schemas, `bootstrap.config.json`, and generated `vitest.config.ts` / `jest.config.ts`.
- Interactive navigation & UX polish: persistent `StatusFooter` key-hint bar on every step, `Esc` back-and-forth step history across all wizards and menus, clean auto-exit after workflow execution, plus Unicode `SummaryTable`, `FolderPreview`, and `MarkdownPanel` summaries for form responses, plugins, rules, and verified MCPs.

## [1.0.0] - 2026-11-23

### Added

- `init` — Interactive React Ink (`@inkjs/ui`) & `--yes` headless wizard for polyglot repos (TypeScript, Go, Rust, Solidity), architecture selector + live folder preview, separated `ui-cli` / `ui-web` / `ui-mobile` packages, and context-selective AI rules.
- `rules` — Searchable Rules Marketplace (`28` framework, language, core, and financial rules).
- `mcps` — Searchable Verified Safe MCP Marketplace (`26` audited MCPs) with `--recommend` stack matching and `mcp.json` generation.
- `normalize` — Existing repository scanner & agent-guided sync for AI agents, rules, skills, MCPs, and security configs.
- `update` — Audited & pinned dependency checker with CVE advisory detection (`CVE-2025-66478`, etc.).
- `validate` — 8-check PR pattern validation gate catching unpinned deps, unverified MCPs, leaked secrets, doc sprawl, wrong test placement, cross-package imports, and Ink/Next.js anti-patterns.
- `generate <module>` — Convention-aware module generator obeying `bootstrap.config.json`.
- Zod `4.6.7` validation across all CLI arguments, interactive inputs, and `bootstrap.config.json`.
