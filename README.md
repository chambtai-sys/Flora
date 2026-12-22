# Flora 🌸

```
  ███████╗██╗      ██████╗ ██████╗  █████╗
  ██╔════╝██║     ██╔═══██╗██╔══██╗██╔══██╗
  █████╗  ██║     ██║   ██║██████╔╝███████║
  ██╔══╝  ██║     ██║   ██║██╔══██╗██╔══██║
  ██║     ███████╗╚██████╔╝██║  ██║██║  ██║
  ╚═╝     ╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝  🌸 v2.0.0
```

**Flora** scaffolds new projects in seconds — APIs, CLI tools, MCP
servers and web apps — with **zero dependencies** everywhere: Flora itself
and everything it generates run on plain Node 18+, no `npm install` needed.

![Flora terminal — real output](docs/screenshots/cli-terminal.png)

## Trailer

[![Watch the trailer](docs/trailer-poster.jpg)](docs/trailer.mp4)

*Click the poster to watch — 29 seconds — rescue #3, plant a project. Peace, Jules.*

## ✨ What's new in 2.0 (vs the beta)

- 🌸 **Two new templates** — `mcp` (MCP server over stdio JSON-RPC) and
  `web` (static site + server), joining `api` and `tool`
- 🚫📦 **Zero dependencies** — dropped chalk/commander/fs-extra; Flora and
  all generated projects run on Node built-ins only
- 👀 **`--dry-run`** — preview the file tree, write nothing
- 🛡️ **Safe by default** — npm-safe name validation (no path traversal),
  refuses non-empty directories unless `--force`
- 🏷️ **`--description` / `--author`** — substituted into package.json,
  README and LICENSE
- 🧪 **Real tests** — the beta's placeholder failing test is gone; Flora's
  suite even runs each generated project's own tests
- 📄 MIT LICENSE added, BETA label dropped

## 🚀 Install

Flora is **not published to npm** (yet). Install from GitHub:

```bash
git clone https://github.com/chambtai-sys/Flora.git
cd Flora
npm link          # makes `flora` available globally
flora --help
```

Or grab the release zip from
[Releases](https://github.com/chambtai-sys/Flora/releases), unzip, and run
`node bin/flora.js --help` (or `npm link` inside the folder).

## 🌼 Usage

```bash
flora list
flora create api my-api
flora create tool my-tool --description "Does useful things" --author "Your Name"
flora create mcp my-mcp --dry-run
flora create web my-site --force
```

Real output:

```text
$ flora create api my-api --description "My new API" --author Perseu
✔ Created my-api (API) — 6 files
my-api/
├── .gitignore
├── LICENSE
├── README.md
├── package.json
├── src/server.js
└── test/api.test.js

Next steps:
  cd my-api
  npm start
  curl http://localhost:3000/health
  npm test

Zero dependencies — no npm install needed. Happy blooming 🌸
```

## 🪴 Templates

| Template | What you get | Run it |
|---|---|---|
| `api` | Node HTTP API: `/`, `/health`, in-memory CRUD `/items`, JSON errors, tests | `npm start` → `curl localhost:3000/health` |
| `tool` | CLI with subcommands (`greet`, `time`), help/version, tests | `node bin/cli.js --help` |
| `mcp` | Minimal MCP server over stdio JSON-RPC (`echo`, `time` tools), handler tests | `npm start` (stdio) |
| `web` | Static site + zero-dep static server (traversal-guarded), tests | `npm start` → http://localhost:3000 |

Every generated project includes README, MIT LICENSE, `.gitignore`,
`package.json` and a passing `node:test` suite.

![Generated web template running](docs/screenshots/web-template.png)

## ⚙️ Options

| Option | Meaning |
|---|---|
| `--description <text>` | Project description (package.json + README) |
| `--author <name>` | Author for package.json + LICENSE (default `Your Name`) |
| `--dry-run` | Print the file tree, write nothing |
| `--force` | Overwrite Flora files in a non-empty directory (unrelated files are kept) |

Names must be npm-safe: lowercase letters, numbers, `-`, `_`, starting with
a letter or number. Colors respect `NO_COLOR` and non-TTY output.
Exit codes: `0` ok, `1` runtime error, `2` usage error.

## 🧪 Tests

```bash
npm test
```

Covers help/version/list, name validation, creating all four templates,
dry-run, force/refusal — and actually runs each generated project's test
suite plus the generated MCP server over stdio. CI runs it on Node 20 + 22.

## ⚠️ Honest limits

- Not on npm — install via clone/release zip + `npm link` (above).
- The `mcp` template is a **minimal skeleton** (initialize/ping/tools),
  not a full MCP SDK.
- The `api` template stores items **in memory** — a demo store, not a DB.
- `--force` overwrites Flora's files but never deletes your other files.

## 🙏 Credits

Flora began in 2026 with **Jules**, Google Labs' coding agent, from
Perseu's direction. Jules is shutting down at the end of 2026, so
**PawOps** 🐾 continued Flora as 2.0 as part of
**Project P.J — Peace, Jules** 🖐😌.

## 📄 License

MIT © Perseu
