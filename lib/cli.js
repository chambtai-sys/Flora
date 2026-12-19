import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, chmodSync } from 'node:fs';
import path from 'node:path';
import { TEMPLATES, EXECUTABLE_FILES, buildTemplate } from './templates.js';

export const VERSION = '2.0.0';

const RESERVED = new Set([
  'node_modules', 'favicon.ico', 'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'lpt1', 'lpt2', 'lpt3',
]);

export function validateName(name) {
  if (!name) return 'Project name is required';
  if (name.length > 64) return 'Project name must be 64 characters or fewer';
  if (!/^[a-z0-9][a-z0-9-_]*$/.test(name)) {
    return 'Invalid project name "' + name + '": use lowercase letters, numbers, "-" and "_" (must start with a letter or number)';
  }
  if (RESERVED.has(name)) return 'Project name "' + name + '" is reserved';
  return null;
}

function makeColors(enabled) {
  const wrap = (code) => (s) => (enabled ? '\x1b[' + code + 'm' + s + '\x1b[0m' : s);
  return {
    pink: wrap('38;5;212'),
    green: wrap('38;5;114'),
    dim: wrap('2'),
    bold: wrap('1'),
    red: wrap('31'),
  };
}

export function logo(c) {
  return [
    c.pink('  ███████╗██╗      ██████╗ ██████╗  █████╗ '),
    c.pink('  ██╔════╝██║     ██╔═══██╗██╔══██╗██╔══██╗'),
    c.green('  █████╗  ██║     ██║   ██║██████╔╝███████║'),
    c.green('  ██╔══╝  ██║     ██║   ██║██╔══██╗██╔══██║'),
    c.pink('  ██║     ███████╗╚██████╔╝██║  ██║██║  ██║'),
    c.pink('  ╚═╝     ╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝') + '  🌸 v' + VERSION,
  ].join('\n');
}

export function helpText(c = makeColors(false)) {
  return [
    logo(c),
    '',
    c.bold('Flora') + ' — scaffold APIs, CLI tools, MCP servers and web apps. Zero dependencies.',
    '',
    'Usage:',
    '  flora create <template> <name> [options]',
    '  flora list',
    '  flora --help | --version',
    '',
    'Templates:',
    ...Object.entries(TEMPLATES).map(([k, t]) => '  ' + k.padEnd(6) + t.description),
    '',
    'Create options:',
    '  --description <text>  Project description (package.json + README)',
    '  --author <name>       Author for package.json + LICENSE (default: Your Name)',
    '  --dry-run             Print the file tree, write nothing',
    '  --force               Overwrite a non-empty target directory',
    '',
    'Examples:',
    '  flora create api my-api',
    '  flora create tool my-tool --description "Does useful things"',
    '  flora create mcp my-mcp --dry-run',
    '  flora create web my-site --force',
  ].join('\n');
}

export function listText(c = makeColors(false)) {
  return [
    c.bold('Flora templates 🌸'),
    '',
    ...Object.entries(TEMPLATES).map(([k, t]) =>
      '  ' + c.pink(k.padEnd(6)) + c.bold(t.title) + ' — ' + t.description +
      '\n         flora create ' + k + ' <name>'),
  ].join('\n');
}

function parseCreateArgs(args) {
  const positional = [];
  const options = { dryRun: false, force: false, description: null, author: null };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--force') options.force = true;
    else if (arg === '--description' || arg === '--author') {
      const value = args[++i];
      if (value === undefined || value.startsWith('--')) {
        return { error: 'Option ' + arg + ' requires a value' };
      }
      options[arg.slice(2)] = value;
    } else if (arg.startsWith('--description=')) options.description = arg.slice(14);
    else if (arg.startsWith('--author=')) options.author = arg.slice(9);
    else if (arg.startsWith('-')) return { error: 'Unknown option: ' + arg };
    else positional.push(arg);
  }
  return { positional, options };
}

function treeText(name, files, c) {
  const paths = Object.keys(files).sort();
  const lines = [c.bold(name + '/')];
  paths.forEach((p, i) => {
    lines.push((i === paths.length - 1 ? '└── ' : '├── ') + p);
  });
  return lines.join('\n');
}

/**
 * Run Flora. Returns an exit code (0 ok, 1 error, 2 usage).
 * io: { cwd, stdout, stderr, color } — injectable for tests.
 */
export async function run(argv, io = {}) {
  const cwd = io.cwd || process.cwd();
  const out = io.stdout || ((s) => console.log(s));
  const err = io.stderr || ((s) => console.error(s));
  const colorEnabled = io.color ?? (!process.env.NO_COLOR && process.stdout.isTTY);
  const c = makeColors(Boolean(colorEnabled));

  const [command, ...rest] = argv;

  if (!command || command === '-h' || command === '--help' || command === 'help') {
    out(helpText(c));
    return 0;
  }
  if (command === '-v' || command === '--version' || command === 'version') {
    out('flora v' + VERSION);
    return 0;
  }
  if (command === 'list' || command === 'templates') {
    out(listText(c));
    return 0;
  }
  if (command !== 'create' && command !== 'new') {
    err(c.red('Unknown command: ' + command));
    err('Run "flora --help" for usage.');
    return 2;
  }

  const parsed = parseCreateArgs(rest);
  if (parsed.error) {
    err(c.red(parsed.error));
    err('Run "flora --help" for usage.');
    return 2;
  }
  const [kind, name, ...extra] = parsed.positional;
  if (!kind || !name || extra.length > 0) {
    err(c.red('Usage: flora create <template> <name> [options]'));
    err('Templates: ' + Object.keys(TEMPLATES).join(', '));
    return 2;
  }
  if (!TEMPLATES[kind]) {
    err(c.red('Unknown template: ' + kind));
    err('Templates: ' + Object.keys(TEMPLATES).join(', ') + '  (see "flora list")');
    return 2;
  }
  const nameError = validateName(name);
  if (nameError) {
    err(c.red(nameError));
    return 2;
  }

  const ctx = {
    name,
    description: parsed.options.description || (name + ' — ' + TEMPLATES[kind].description),
    author: parsed.options.author || 'Your Name',
  };
  const files = buildTemplate(kind, ctx);
  const target = path.join(cwd, name);

  if (parsed.options.dryRun) {
    out(logo(c));
    out('');
    out(c.dim('Dry run — nothing will be written:'));
    out(treeText(name, files, c));
    out('');
    out(Object.keys(files).length + ' files would be created in ./' + name);
    return 0;
  }

  if (existsSync(target)) {
    if (!statSync(target).isDirectory()) {
      err(c.red('Cannot create ' + name + ': a file with that name already exists'));
      return 1;
    }
    if (readdirSync(target).length > 0 && !parsed.options.force) {
      err(c.red('Directory "' + name + '" already exists and is not empty.'));
      err('Use --force to overwrite Flora files inside it, or pick another name.');
      return 1;
    }
  }

  try {
    for (const [rel, content] of Object.entries(files)) {
      const dest = path.join(target, rel);
      mkdirSync(path.dirname(dest), { recursive: true });
      writeFileSync(dest, content);
      if (EXECUTABLE_FILES.has(rel)) {
        try { chmodSync(dest, 0o755); } catch { /* Windows: ignore */ }
      }
    }
  } catch (e) {
    err(c.red('Failed to create ' + name + ': ' + e.message));
    return 1;
  }

  out(logo(c));
  out('');
  out(c.green('✔') + ' Created ' + c.bold(name) + ' (' + TEMPLATES[kind].title + ') — ' +
    Object.keys(files).length + ' files');
  out(treeText(name, files, c));
  out('');
  out('Next steps:');
  out('  cd ' + name);
  for (const step of TEMPLATES[kind].nextSteps) out('  ' + step);
  out('');
  out(c.dim('Zero dependencies — no npm install needed. Happy blooming 🌸'));
  return 0;
}
