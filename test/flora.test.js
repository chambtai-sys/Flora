import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { run, validateName, VERSION } from '../lib/cli.js';
import { TEMPLATES, buildTemplate } from '../lib/templates.js';

const exec = promisify(execFile);

function tmp() {
  return mkdtempSync(path.join(tmpdir(), 'flora-test-'));
}

function capture(cwd) {
  const out = [];
  const err = [];
  return {
    io: { cwd, stdout: (s) => out.push(s), stderr: (s) => err.push(s), color: false },
    out: () => out.join('\n'),
    err: () => err.join('\n'),
  };
}

test('help, version, list', async () => {
  const dir = tmp();
  let c = capture(dir);
  assert.equal(await run(['--help'], c.io), 0);
  assert.match(c.out(), /flora create <template> <name>/);
  assert.match(c.out(), /🌸 v2\.0\.0/);

  c = capture(dir);
  assert.equal(await run(['--version'], c.io), 0);
  assert.equal(c.out(), 'flora v' + VERSION);

  c = capture(dir);
  assert.equal(await run(['list'], c.io), 0);
  for (const kind of Object.keys(TEMPLATES)) assert.match(c.out(), new RegExp(kind));
});

test('unknown command/template and usage errors exit 2', async () => {
  const dir = tmp();
  assert.equal(await run(['nope'], capture(dir).io), 2);
  assert.equal(await run(['create'], capture(dir).io), 2);
  assert.equal(await run(['create', 'api'], capture(dir).io), 2);
  assert.equal(await run(['create', 'nope', 'x'], capture(dir).io), 2);
  assert.equal(await run(['create', 'api', 'x', '--bogus'], capture(dir).io), 2);
  assert.equal(await run(['create', 'api', 'x', '--description'], capture(dir).io), 2);
});

test('name validation rejects traversal, uppercase, reserved', () => {
  assert.equal(validateName('my-api_2'), null);
  for (const bad of ['../evil', 'a/b', 'MyApp', '-lead', 'has space', 'node_modules', '', 'a'.repeat(65), '.hidden']) {
    assert.ok(validateName(bad), 'expected rejection: ' + JSON.stringify(bad));
  }
});

test('create each template: files exist, name/description/author substituted', async () => {
  for (const kind of Object.keys(TEMPLATES)) {
    const dir = tmp();
    const name = 'demo-' + kind;
    const c = capture(dir);
    const code = await run(
      ['create', kind, name, '--description', 'A demo ' + kind, '--author', 'Ada Lovelace'],
      c.io,
    );
    assert.equal(code, 0, c.err());
    const root = path.join(dir, name);
    const expected = Object.keys(buildTemplate(kind, { name, description: 'A demo ' + kind, author: 'Ada Lovelace' }));
    for (const rel of expected) {
      assert.ok(existsSync(path.join(root, rel)), kind + ' missing ' + rel);
    }
    const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    assert.equal(pkg.name, name);
    assert.equal(pkg.description, 'A demo ' + kind);
    assert.equal(pkg.author, 'Ada Lovelace');
    assert.equal(pkg.license, 'MIT');
    assert.match(readFileSync(path.join(root, 'README.md'), 'utf8'), new RegExp(name));
    assert.match(readFileSync(path.join(root, 'LICENSE'), 'utf8'), /Ada Lovelace/);
    assert.match(c.out(), /Created/);
  }
});

test('dry-run prints tree and writes nothing', async () => {
  const dir = tmp();
  const c = capture(dir);
  assert.equal(await run(['create', 'api', 'ghost', '--dry-run'], c.io), 0);
  assert.match(c.out(), /Dry run/);
  assert.match(c.out(), /src\/server\.js/);
  assert.equal(existsSync(path.join(dir, 'ghost')), false);
});

test('refuses non-empty dir without --force, overwrites with it', async () => {
  const dir = tmp();
  assert.equal(await run(['create', 'tool', 'mine'], capture(dir).io), 0);
  writeFileSync(path.join(dir, 'mine', 'keep.txt'), 'keep me');

  const refused = capture(dir);
  assert.equal(await run(['create', 'tool', 'mine'], refused.io), 1);
  assert.match(refused.err(), /--force/);

  assert.equal(await run(['create', 'tool', 'mine', '--force'], capture(dir).io), 0);
  // --force overwrites Flora files but does not delete unrelated files.
  assert.equal(readFileSync(path.join(dir, 'mine', 'keep.txt'), 'utf8'), 'keep me');
});

test('refuses when a file blocks the target name; empty dir is ok', async () => {
  const dir = tmp();
  writeFileSync(path.join(dir, 'blocked'), 'x');
  assert.equal(await run(['create', 'api', 'blocked'], capture(dir).io), 1);
  mkdirSync(path.join(dir, 'empty-one'));
  assert.equal(await run(['create', 'api', 'empty-one'], capture(dir).io), 0);
});

test('generated api + tool projects pass their own tests', async () => {
  const dir = tmp();
  for (const kind of ['api', 'tool', 'mcp', 'web']) {
    const name = 'gen-' + kind;
    assert.equal(await run(['create', kind, name], capture(dir).io), 0);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const { stdout } = await exec('node', ['--test'], { cwd: path.join(dir, name), env });
    assert.match(stdout, /pass [1-9]/, kind + ' generated tests should pass:\n' + stdout);
    assert.doesNotMatch(stdout, /fail [1-9]/);
  }
});

test('generated tool runs via its bin', async () => {
  const dir = tmp();
  await run(['create', 'tool', 'greeter'], capture(dir).io);
  const { stdout } = await exec('node', ['bin/cli.js', 'greet', 'Perseu'], {
    cwd: path.join(dir, 'greeter'),
  });
  assert.match(stdout, /Hello, Perseu/);
});

test('generated mcp server answers JSON-RPC over stdio', async () => {
  const dir = tmp();
  await run(['create', 'mcp', 'echo-mcp'], capture(dir).io);
  const input = [
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'echo', arguments: { text: 'bloom' } } }),
    '',
  ].join('\n');
  const { stdout } = await new Promise((resolve, reject) => {
    const child = execFile('node', ['src/server.js'], { cwd: path.join(dir, 'echo-mcp') },
      (err, stdout, stderr) => (err ? reject(err) : resolve({ stdout, stderr })));
    child.stdin.end(input);
  });
  const lines = stdout.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].result.serverInfo.name, 'echo-mcp');
  assert.equal(lines[1].result.content[0].text, 'bloom');
});
