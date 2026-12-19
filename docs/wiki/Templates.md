# Templates

Every template includes README, MIT LICENSE, `.gitignore`, `package.json`
(name/description/author substituted) and a passing `node:test` suite.
All zero-dependency, Node 18+.

## `api` — HTTP API

```bash
flora create api my-api
cd my-api && npm start
```

Plain Node `http` server (`src/server.js`, exports `createServer()` for
tests): `GET /`, `GET /health`, in-memory CRUD on `/items`
(POST validates `title`, JSON errors, 1 MB body cap). Items reset on
restart — swap the store for a database when ready.

## `tool` — CLI tool

```bash
flora create tool my-tool
cd my-tool && node bin/cli.js greet World
```

Subcommands (`greet`, `time`), `--help`/`--version`, logic in
`lib/cli.js` (`run(argv, io)` returns an exit code, easy to test),
executable `bin/cli.js`, `bin` entry in package.json for `npm link`.

## `mcp` — MCP server

```bash
flora create mcp my-mcp
cd my-mcp && npm start   # JSON-RPC on stdio
```

Minimal Model Context Protocol skeleton: `initialize`, `ping`,
`tools/list`, `tools/call` with `echo` and `time` demo tools.
Handler logic lives in `lib/handler.js`; `src/server.js` is the stdio
transport (logs go to stderr — stdout is the protocol channel).
Honest scope: a starting skeleton, not a full MCP SDK.

## `web` — Web app

```bash
flora create web my-site
cd my-site && npm start   # http://localhost:3000
```

Static site in `public/` (HTML/CSS/JS, light/dark aware) plus a
zero-dependency static server with path-traversal guard and content
types. Deploy `public/` to any static host.
