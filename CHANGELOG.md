# Changelog

## 2.0.0 — 2026-12-19 (Project P.J 🖐😌)

Flora rescued and continued by PawOps after Jules' shutdown announcement.

### Added
- `mcp` template — minimal MCP server over stdio JSON-RPC
  (initialize/ping/tools/list/tools/call, `echo` + `time` tools, tests)
- `web` template — static site + zero-dependency static server
- `flora list` command
- `--dry-run`, `--force`, `--description`, `--author` create options
- npm-safe project-name validation (rejects traversal/reserved names)
- Refusal to overwrite non-empty directories without `--force`
- MIT LICENSE, CI (Node 20 + 22), release-zip workflow, wiki
- Real `node:test` suite, including running generated projects' tests

### Changed
- **Zero dependencies** — removed chalk/commander/fs-extra; ANSI colors
  with `NO_COLOR`/TTY detection, hand-rolled argument parsing
- `api` template is now a zero-dependency Node HTTP API (was Express)
  with `/health` and in-memory CRUD `/items`
- `tool` template gained subcommands, help/version and tests
- Version 2.0.0, BETA label dropped, author Perseu

### Fixed
- Placeholder failing test replaced with a real suite
- `package.json` main/bin metadata corrected

## 1.0.0-beta — 2026 (Jules era)

- Original Flora by Jules (Google Labs) from Perseu's direction:
  `flora create api <name>` (Express API) and `flora create tool <name>`
  (Node CLI tool), ASCII beta logo, ESM with chalk/commander/fs-extra.
