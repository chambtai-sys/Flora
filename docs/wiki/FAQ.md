# FAQ

## Is Flora on npm?

Not yet. Install from GitHub (clone or release zip) and `npm link`, or
run `node bin/flora.js` directly. See [Getting Started](Getting-Started).

## Do generated projects need `npm install`?

No. Flora 2.0 and all four templates use only Node 18+ built-ins.

## Will Flora overwrite my files?

Not by default: a non-empty target directory is refused. `--force`
overwrites Flora's own files inside it but never deletes unrelated
files. `--dry-run` previews the tree and writes nothing.

## What project names are allowed?

npm-safe names: lowercase letters, numbers, `-` and `_`, starting with
a letter or number, up to 64 chars. Path traversal (`../x`), uppercase
and reserved names (`node_modules`, …) are rejected.

## How complete is the `mcp` template?

It's a minimal skeleton: `initialize`, `ping`, `tools/list`,
`tools/call` with `echo`/`time` demo tools over stdio JSON-RPC.
Add resources/prompts/etc. in `lib/handler.js` as needed.

## Is the `api` template production-ready?

It's a clean starting point: JSON errors, body-size cap, tests.
Items are stored in memory and there's no auth — add a database and
auth before exposing it publicly.

## Colors / scripting?

Colors auto-disable on non-TTY output and respect `NO_COLOR`.
Exit codes: `0` ok, `1` runtime error, `2` usage error.

## Tests / CI / releases?

`npm test` locally; GitHub Actions runs Node 20 + 22. Pushing a `v*`
tag publishes a release with a source zip.
