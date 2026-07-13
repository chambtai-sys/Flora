# Flora 🌸

```text
  ______ _
 |  ____| |
 | |__  | | ___  _ __ __ _
 |  __| | |/ _ \ | '__/ _` |
 | |    | | (_) | | | (_| |
 |_|    |_|\___/|_|  \__,_| beta
```

**Flora** is a powerful CLI that lets you sprout new APIs and tools in seconds.

## Installation

```bash
npm install -g flora-cli
```
*(Note: Use `node bin/flora.js` for local development)*

## Features

- 🚀 **Quick Scaffolding**: Create production-ready API and CLI tool structures instantly.
- 🎨 **Stylized UI**: Beautiful ASCII art and colored output for a better developer experience.
- 🛠️ **Customizable**: Generates clean, modern ESM code that's easy to extend.

## Usage

### Create a new API

Spawns a new Express-based API project.

```bash
flora create api my-awesome-api
```

### Create a new CLI Tool

Spawns a new Node.js CLI tool project.

```bash
flora create tool my-handy-tool
```

## Getting Started

After creating a project, follow the on-screen instructions:

```bash
cd <project-name>
npm install
npm start (for APIs)
# OR
npm link (for CLI tools)
```

## Commands

- `flora create api <name>`: Create a new API project.
- `flora create tool <name>`: Create a new CLI tool project.
- `flora --help`: Show help information.

---
Built with ❤️ by the Flora team.
