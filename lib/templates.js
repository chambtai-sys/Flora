// Flora 2.0 templates. Each template is a map of relative path -> file
// content, with the project name / description / author already substituted.
// Generated projects are zero-dependency: they run with plain Node 18+,
// no `npm install` required.

export const TEMPLATES = {
  api: {
    title: 'API',
    description: 'Zero-dependency Node HTTP API (health + in-memory CRUD)',
    nextSteps: ['npm start', 'curl http://localhost:3000/health', 'npm test'],
  },
  tool: {
    title: 'CLI tool',
    description: 'Node command-line tool with subcommands, help and tests',
    nextSteps: ['node bin/cli.js --help', 'node bin/cli.js greet World', 'npm test'],
  },
  mcp: {
    title: 'MCP server',
    description: 'Minimal MCP server over stdio JSON-RPC (echo + time tools)',
    nextSteps: ['npm start   # speaks JSON-RPC on stdio', 'npm test'],
  },
  web: {
    title: 'Web app',
    description: 'Static site (HTML/CSS/JS) + zero-dependency static server',
    nextSteps: ['npm start', 'open http://localhost:3000', 'npm test'],
  },
};

export const EXECUTABLE_FILES = new Set(['bin/cli.js']);

function license(author) {
  const year = new Date().getFullYear();
  return `MIT License

Copyright (c) ${year} ${author}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
}

const GITIGNORE = `node_modules/
*.log
.DS_Store
.env
coverage/
`;

function pkg({ name, description, author }, extra = {}) {
  return JSON.stringify({
    name,
    version: '0.1.0',
    description,
    type: 'module',
    author,
    license: 'MIT',
    engines: { node: '>=18' },
    ...extra,
  }, null, 2) + '\n';
}

function base(ctx) {
  return {
    'LICENSE': license(ctx.author),
    '.gitignore': GITIGNORE,
  };
}

// ---------------------------------------------------------------- api ----
function apiTemplate(ctx) {
  const { name, description, author } = ctx;
  return {
    ...base(ctx),
    'package.json': pkg(ctx, {
      main: 'src/server.js',
      scripts: { start: 'node src/server.js', test: 'node --test' },
    }),
    'README.md': `# ${name}

${description}

Scaffolded with [Flora](https://github.com/chambtai-sys/Flora) 🌸 — zero
dependencies, plain Node 18+. No \`npm install\` needed.

## Run

~~~bash
npm start            # http://localhost:3000  (PORT env to change)
npm test
~~~

## Routes

| Method | Path | Description |
|---|---|---|
| GET | \`/\` | Service info |
| GET | \`/health\` | Health check |
| GET | \`/items\` | List items |
| POST | \`/items\` | Create item — JSON body \`{"title": "..."}\` |
| GET | \`/items/:id\` | Get one item |
| DELETE | \`/items/:id\` | Delete one item |

Items live in memory (they reset on restart) — swap \`src/server.js\`'s
store for a real database when you outgrow the demo.

## License

MIT © ${author}
`,
    'src/server.js': `import { createServer as createHttpServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const SERVICE = ${JSON.stringify(name)};

export function createServer() {
  const items = new Map();
  let nextId = 1;

  function send(res, status, body) {
    const text = JSON.stringify(body);
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    res.end(text);
  }

  async function readJson(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1_000_000) throw Object.assign(new Error('Body too large'), { status: 413 });
      chunks.push(chunk);
    }
    if (chunks.length === 0) return {};
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw Object.assign(new Error('Invalid JSON body'), { status: 400 });
    }
  }

  return createHttpServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname.replace(/\\/+$/, '') || '/';
      const itemMatch = path.match(/^\\/items\\/(\\d+)$/);

      if (req.method === 'GET' && path === '/') {
        return send(res, 200, { name: SERVICE, message: 'API is running', routes: ['/health', '/items'] });
      }
      if (req.method === 'GET' && path === '/health') {
        return send(res, 200, { status: 'ok', service: SERVICE, uptime: process.uptime() });
      }
      if (req.method === 'GET' && path === '/items') {
        return send(res, 200, { items: [...items.values()] });
      }
      if (req.method === 'POST' && path === '/items') {
        const body = await readJson(req);
        if (!body || typeof body.title !== 'string' || body.title.trim() === '') {
          return send(res, 400, { error: 'Field "title" (non-empty string) is required' });
        }
        const item = { id: nextId++, title: body.title.trim(), createdAt: new Date().toISOString() };
        items.set(item.id, item);
        return send(res, 201, item);
      }
      if (itemMatch && req.method === 'GET') {
        const item = items.get(Number(itemMatch[1]));
        return item ? send(res, 200, item) : send(res, 404, { error: 'Item not found' });
      }
      if (itemMatch && req.method === 'DELETE') {
        const existed = items.delete(Number(itemMatch[1]));
        return existed ? send(res, 200, { deleted: true }) : send(res, 404, { error: 'Item not found' });
      }
      return send(res, 404, { error: 'Not found', method: req.method, path });
    } catch (err) {
      return send(res, err.status || 500, { error: err.message || 'Internal error' });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, () => {
    console.log(SERVICE + ' listening on http://localhost:' + port);
  });
}
`,
    'test/api.test.js': `import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

let server;
let base;

before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());

test('GET /health', async () => {
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('items CRUD', async () => {
  const created = await fetch(base + '/items', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'first' }),
  });
  assert.equal(created.status, 201);
  const item = await created.json();
  assert.equal(item.title, 'first');

  const list = await (await fetch(base + '/items')).json();
  assert.equal(list.items.length, 1);

  const del = await fetch(base + '/items/' + item.id, { method: 'DELETE' });
  assert.equal(del.status, 200);
  assert.equal((await fetch(base + '/items/' + item.id)).status, 404);
});

test('validation and 404s are JSON', async () => {
  const bad = await fetch(base + '/items', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(bad.status, 400);
  assert.match((await bad.json()).error, /title/);
  assert.equal((await fetch(base + '/nope')).status, 404);
});
`,
  };
}

// --------------------------------------------------------------- tool ----
function toolTemplate(ctx) {
  const { name, description, author } = ctx;
  return {
    ...base(ctx),
    'package.json': pkg(ctx, {
      main: 'lib/cli.js',
      bin: { [name]: 'bin/cli.js' },
      scripts: { start: 'node bin/cli.js --help', test: 'node --test' },
    }),
    'README.md': `# ${name}

${description}

Scaffolded with [Flora](https://github.com/chambtai-sys/Flora) 🌸 — zero
dependencies, plain Node 18+.

## Usage

~~~bash
node bin/cli.js --help
node bin/cli.js greet World
node bin/cli.js time
npm test
~~~

Link it globally for development with \`npm link\`, then run \`${name}\`
from anywhere.

## License

MIT © ${author}
`,
    'lib/cli.js': `export const VERSION = '0.1.0';
export const NAME = ${JSON.stringify(name)};

export function greet(who = 'World') {
  return 'Hello, ' + who + '! 🌸';
}

export function helpText() {
  return [
    NAME + ' v' + VERSION,
    '',
    'Usage: ' + NAME + ' <command> [args]',
    '',
    'Commands:',
    '  greet [name]   Print a greeting (default: World)',
    '  time           Print the current date and time (ISO)',
    '',
    'Options:',
    '  -h, --help     Show this help',
    '  -v, --version  Show version',
  ].join('\\n');
}

/** Run the CLI. Returns an exit code; output goes through io. */
export function run(argv, io = { stdout: console.log, stderr: console.error }) {
  const [command, ...rest] = argv;
  if (!command || command === '-h' || command === '--help' || command === 'help') {
    io.stdout(helpText());
    return 0;
  }
  if (command === '-v' || command === '--version' || command === 'version') {
    io.stdout(NAME + ' v' + VERSION);
    return 0;
  }
  if (command === 'greet') {
    io.stdout(greet(rest.join(' ') || undefined));
    return 0;
  }
  if (command === 'time') {
    io.stdout(new Date().toISOString());
    return 0;
  }
  io.stderr('Unknown command: ' + command);
  io.stderr('Run "' + NAME + ' --help" for usage.');
  return 2;
}
`,
    'bin/cli.js': `#!/usr/bin/env node
import { run } from '../lib/cli.js';

process.exitCode = run(process.argv.slice(2));
`,
    'test/cli.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, greet } from '../lib/cli.js';

function capture(argv) {
  const out = [];
  const err = [];
  const code = run(argv, { stdout: (s) => out.push(s), stderr: (s) => err.push(s) });
  return { code, out: out.join('\\n'), err: err.join('\\n') };
}

test('greet', () => {
  assert.match(greet('Ada'), /Hello, Ada/);
  assert.match(capture(['greet', 'Ada']).out, /Hello, Ada/);
  assert.equal(capture(['greet']).code, 0);
});

test('help and version', () => {
  assert.match(capture(['--help']).out, /Usage:/);
  assert.match(capture(['--version']).out, /v0\\.1\\.0/);
});

test('unknown command exits 2', () => {
  const r = capture(['nope']);
  assert.equal(r.code, 2);
  assert.match(r.err, /Unknown command/);
});
`,
  };
}

// ---------------------------------------------------------------- mcp ----
function mcpTemplate(ctx) {
  const { name, description, author } = ctx;
  return {
    ...base(ctx),
    'package.json': pkg(ctx, {
      main: 'src/server.js',
      bin: { [name]: 'src/server.js' },
      scripts: { start: 'node src/server.js', test: 'node --test' },
    }),
    'README.md': `# ${name}

${description}

Scaffolded with [Flora](https://github.com/chambtai-sys/Flora) 🌸 — a
**minimal** [Model Context Protocol](https://modelcontextprotocol.io)
server over stdio JSON-RPC. Zero dependencies, plain Node 18+.

> Honest scope: this implements the core handshake (\`initialize\`, \`ping\`,
> \`tools/list\`, \`tools/call\`) with two demo tools. It is a starting
> skeleton, not a full MCP SDK — add resources/prompts/sampling as needed.

## Run

~~~bash
npm start    # speaks newline-delimited JSON-RPC on stdin/stdout
npm test
~~~

Point your MCP client at \`node src/server.js\` (absolute path) as a stdio
server command.

## Tools

| Tool | Arguments | Returns |
|---|---|---|
| \`echo\` | \`{ "text": "..." }\` | The same text |
| \`time\` | \`{}\` | Current ISO timestamp |

Add tools in \`lib/handler.js\` (\`TOOLS\` list + \`callTool\` switch).

## License

MIT © ${author}
`,
    'lib/handler.js': `export const SERVER_INFO = { name: ${JSON.stringify(name)}, version: '0.1.0' };
export const PROTOCOL_VERSION = '2024-11-05';

export const TOOLS = [
  {
    name: 'echo',
    description: 'Echo back the given text',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', description: 'Text to echo' } },
      required: ['text'],
    },
  },
  {
    name: 'time',
    description: 'Return the current date and time as an ISO string',
    inputSchema: { type: 'object', properties: {} },
  },
];

function textResult(text) {
  return { content: [{ type: 'text', text }] };
}

export function callTool(name, args = {}) {
  if (name === 'echo') {
    if (typeof args.text !== 'string') {
      throw Object.assign(new Error('echo requires a string "text" argument'), { code: -32602 });
    }
    return textResult(args.text);
  }
  if (name === 'time') {
    return textResult(new Date().toISOString());
  }
  throw Object.assign(new Error('Unknown tool: ' + name), { code: -32602 });
}

/**
 * Handle one JSON-RPC message. Returns a response object, or null for
 * notifications (which must not be answered).
 */
export function handleMessage(msg) {
  if (!msg || typeof msg.method !== 'string') {
    return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const isNotification = msg.id === undefined || msg.id === null;
  const reply = (result) => (isNotification ? null : { jsonrpc: '2.0', id: msg.id, result });
  const fail = (code, message) => (isNotification ? null : { jsonrpc: '2.0', id: msg.id, error: { code, message } });

  try {
    switch (msg.method) {
      case 'initialize':
        return reply({
          protocolVersion: msg.params?.protocolVersion || PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        });
      case 'notifications/initialized':
      case 'notifications/cancelled':
        return null;
      case 'ping':
        return reply({});
      case 'tools/list':
        return reply({ tools: TOOLS });
      case 'tools/call': {
        const { name, arguments: args } = msg.params || {};
        if (!name) return fail(-32602, 'tools/call requires params.name');
        return reply(callTool(name, args || {}));
      }
      default:
        return fail(-32601, 'Method not found: ' + msg.method);
    }
  } catch (err) {
    return fail(err.code || -32603, err.message || 'Internal error');
  }
}
`,
    'src/server.js': `#!/usr/bin/env node
import { createInterface } from 'node:readline';
import { handleMessage } from '../lib/handler.js';

// MCP stdio transport: newline-delimited JSON-RPC.
// IMPORTANT: stdout is the protocol channel — log to stderr only.
const rl = createInterface({ input: process.stdin });

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    process.stdout.write(JSON.stringify({
      jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' },
    }) + '\\n');
    return;
  }
  const response = handleMessage(msg);
  if (response) process.stdout.write(JSON.stringify(response) + '\\n');
});

console.error(${JSON.stringify(name)} + ' MCP server ready on stdio');
`,
    'test/handler.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleMessage } from '../lib/handler.js';

test('initialize handshake', () => {
  const res = handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
  assert.equal(res.id, 1);
  assert.equal(res.result.serverInfo.name, ${JSON.stringify(name)});
  assert.ok(res.result.capabilities.tools);
});

test('notifications get no response', () => {
  assert.equal(handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
});

test('tools/list and tools/call echo + time', () => {
  const list = handleMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.deepEqual(list.result.tools.map((t) => t.name), ['echo', 'time']);

  const echo = handleMessage({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'echo', arguments: { text: 'hi' } } });
  assert.equal(echo.result.content[0].text, 'hi');

  const time = handleMessage({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'time', arguments: {} } });
  assert.match(time.result.content[0].text, /^\\d{4}-\\d{2}-\\d{2}T/);
});

test('unknown method and bad tool args error cleanly', () => {
  const res = handleMessage({ jsonrpc: '2.0', id: 5, method: 'nope/nope' });
  assert.equal(res.error.code, -32601);
  const bad = handleMessage({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'echo', arguments: {} } });
  assert.equal(bad.error.code, -32602);
});
`,
  };
}

// ---------------------------------------------------------------- web ----
function webTemplate(ctx) {
  const { name, description, author } = ctx;
  return {
    ...base(ctx),
    'package.json': pkg(ctx, {
      main: 'server.js',
      scripts: { start: 'node server.js', test: 'node --test' },
    }),
    'README.md': `# ${name}

${description}

Scaffolded with [Flora](https://github.com/chambtai-sys/Flora) 🌸 — a
static site plus a zero-dependency Node static server. No build step,
no \`npm install\`.

## Run

~~~bash
npm start            # http://localhost:3000  (PORT env to change)
npm test
~~~

Edit \`public/index.html\`, \`public/style.css\` and \`public/app.js\`.
Deploy the \`public/\` folder to any static host when ready.

## License

MIT © ${author}
`,
    'server.js': `import { createServer as createHttpServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

export function createStaticServer(publicDir = PUBLIC_DIR) {
  const root = path.resolve(publicDir);
  return createHttpServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/') pathname = '/index.html';
      const filePath = path.resolve(root, '.' + pathname);
      if (filePath !== root && !filePath.startsWith(root + path.sep)) {
        res.writeHead(403, { 'content-type': 'text/plain' });
        return res.end('Forbidden');
      }
      const data = await readFile(filePath);
      res.writeHead(200, { 'content-type': TYPES[path.extname(filePath)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  createStaticServer().listen(port, () => {
    console.log(${JSON.stringify(name)} + ' serving on http://localhost:' + port);
  });
}
`,
    'public/index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="card">
    <div class="flower" aria-hidden="true">🌸</div>
    <h1>${name}</h1>
    <p>${description}</p>
    <p class="hint">Edit <code>public/index.html</code> to make it yours.</p>
    <button id="bloom" type="button">Bloom</button>
    <p id="count" aria-live="polite"></p>
  </main>
  <script src="app.js"></script>
</body>
</html>
`,
    'public/style.css': `:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  background: linear-gradient(160deg, #fdf2f8, #ecfdf5);
  color: #1f2937; padding: 1rem;
}
@media (prefers-color-scheme: dark) {
  body { background: linear-gradient(160deg, #1f1025, #0b1f17); color: #f3f4f6; }
}
.card {
  text-align: center; max-width: 32rem; padding: 2.5rem 2rem;
  background: color-mix(in srgb, Canvas 88%, transparent);
  border: 1px solid color-mix(in srgb, currentColor 15%, transparent);
  border-radius: 1.25rem; box-shadow: 0 20px 50px rgb(0 0 0 / 0.12);
}
.flower { font-size: 3.5rem; line-height: 1; }
h1 { margin: 0.5rem 0; font-size: 2.25rem; }
.hint { opacity: 0.75; }
code { font-family: ui-monospace, Consolas, monospace; }
button {
  font: inherit; font-weight: 600; cursor: pointer;
  padding: 0.6rem 1.4rem; border: 0; border-radius: 999px;
  background: #db2777; color: #fff;
}
button:hover { background: #be185d; }
`,
    'public/app.js': `let blooms = 0;
const button = document.getElementById('bloom');
const count = document.getElementById('count');

button.addEventListener('click', () => {
  blooms += 1;
  count.textContent = '🌸'.repeat(Math.min(blooms, 20)) + ' (' + blooms + ')';
});
`,
    'test/server.test.js': `import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createStaticServer } from '../server.js';

let server;
let port;

before(async () => {
  server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});
after(() => server.close());

function rawGet(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8'), type: res.headers['content-type'] }));
    }).on('error', reject);
  });
}

test('serves index and assets', async () => {
  const home = await rawGet('/');
  assert.equal(home.status, 200);
  assert.match(home.body, /${name}/);
  assert.match(home.type, /text\\/html/);
  assert.equal((await rawGet('/style.css')).status, 200);
  assert.equal((await rawGet('/app.js')).status, 200);
});

test('404 and traversal guard', async () => {
  assert.equal((await rawGet('/missing.txt')).status, 404);
  const escape = await rawGet('/%2e%2e/package.json');
  assert.ok([403, 404].includes(escape.status));
  assert.doesNotMatch(escape.body, /"name"/);
});
`,
  };
}

const BUILDERS = { api: apiTemplate, tool: toolTemplate, mcp: mcpTemplate, web: webTemplate };

export function buildTemplate(kind, ctx) {
  const builder = BUILDERS[kind];
  if (!builder) throw new Error('Unknown template: ' + kind);
  return builder(ctx);
}
