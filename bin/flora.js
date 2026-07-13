#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs-extra';
import path from 'path';

const program = new Command();

const logo = `
  ______ _
 |  ____| |
 | |__  | | ___  _ __ __ _
 |  __| | |/ _ \\| '__/ _\` |
 | |    | | (_) | | | (_| |
 |_|    |_|\\___/|_|  \\__,_| ${chalk.yellow('beta')}

`;

program
  .name('flora')
  .description('CLI to create perfect APIs and tools')
  .version('1.0.0');

program.on('--help', () => {
  console.log(chalk.greenBright(logo));
});

program
  .command('create <type> <name>')
  .description('create a new api or tool')
  .action(async (type, name) => {
    console.log(chalk.greenBright(logo));
    const projectPath = path.join(process.cwd(), name);

    if (await fs.pathExists(projectPath)) {
      console.error(chalk.red(`Error: Directory ${name} already exists.`));
      process.exit(1);
    }

    if (type === 'api') {
      console.log(chalk.blue(`Scaffolding API project: ${name}...`));
      await fs.ensureDir(projectPath);

      const packageJson = {
        name,
        version: '1.0.0',
        main: 'index.js',
        type: 'module',
        dependencies: {
          express: '^4.21.0'
        },
        scripts: {
          start: 'node index.js'
        }
      };

      await fs.writeJson(path.join(projectPath, 'package.json'), packageJson, { spaces: 2 });

      const indexJs = `
import express from 'express';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to your Flora-generated API!' });
});

app.listen(PORT, () => {
  console.log(\`Server running on http://localhost:\${PORT}\`);
});
`;
      await fs.writeFile(path.join(projectPath, 'index.js'), indexJs.trim());
      console.log(chalk.green(`\nSuccess! Created ${name} at ${projectPath}`));
      console.log(`\nTo get started:\n  cd ${name}\n  npm install\n  npm start`);

    } else if (type === 'tool') {
      console.log(chalk.blue(`Scaffolding CLI tool project: ${name}...`));
      await fs.ensureDir(projectPath);
      await fs.ensureDir(path.join(projectPath, 'bin'));

      const packageJson = {
        name,
        version: '1.0.0',
        type: 'module',
        bin: {
          [name]: './bin/index.js'
        },
        dependencies: {
          chalk: '^5.3.0',
          commander: '^12.1.0'
        }
      };

      await fs.writeJson(path.join(projectPath, 'package.json'), packageJson, { spaces: 2 });

      const binIndexJs = `
#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';

const program = new Command();

program
  .name('${name}')
  .description('A CLI tool created with Flora')
  .version('1.0.0')
  .action(() => {
    console.log(chalk.cyan('Hello from your new Flora-generated CLI tool: ${name}!'));
  });

program.parse();
`;
      await fs.writeFile(path.join(projectPath, 'bin', 'index.js'), binIndexJs.trim());
      await fs.chmod(path.join(projectPath, 'bin', 'index.js'), 0o755);

      console.log(chalk.green(`\nSuccess! Created ${name} at ${projectPath}`));
      console.log(`\nTo get started:\n  cd ${name}\n  npm install\n  npm link\n  ${name} --help`);

    } else {
      console.error(chalk.red(`Error: Unknown type ${type}. Use 'api' or 'tool'.`));
      process.exit(1);
    }
  });

program.parse();
