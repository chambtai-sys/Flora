# Getting Started

## Prerequisites

Node.js 18 or newer. That's it — Flora has zero dependencies.

## Install

Flora is not published to npm (yet). From GitHub:

```bash
git clone https://github.com/chambtai-sys/Flora.git
cd Flora
npm link        # `flora` command available globally
flora --help
```

Or download the release zip, unzip, and use `node bin/flora.js` directly
(or `npm link` inside the folder).

## Your first project

```bash
flora list
flora create api my-api --description "My new API" --author "Your Name"
cd my-api
npm start                       # http://localhost:3000
curl http://localhost:3000/health
npm test
```

No `npm install` anywhere — generated projects use Node built-ins only.

## Options

| Option | Meaning |
|---|---|
| `--description <text>` | package.json + README description |
| `--author <name>` | package.json + LICENSE author |
| `--dry-run` | Print the file tree, write nothing |
| `--force` | Overwrite Flora files in a non-empty directory |

Project names must be npm-safe (lowercase, numbers, `-`, `_`).
Flora refuses to overwrite a non-empty directory without `--force`, and
`--force` never deletes your unrelated files.

## Tests

```bash
npm test
```

Runs Flora's suite, which also generates all four templates and runs
their own tests.
