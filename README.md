<p align="center">
  <img src="cover.png" alt="portcheck logo" width="100%">
</p>

<h1 align="center">portcheck</h1>
<p align="center">
  <strong>Find what's on your ports — fast.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#usage">Usage</a> •
  <a href="#examples">Examples</a> •
  <a href="#development">Development</a> •
  <a href="#license">License</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6.svg" alt="TypeScript">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License">
  <img src="https://img.shields.io/badge/version-0.1.0-green.svg" alt="v0.1.0">
  <img src="https://img.shields.io/badge/Node-%3E%3D18-339933.svg" alt="Node >=18">
</p>

---

**portcheck** is a production-grade CLI tool for developers who need to quickly identify and resolve port conflicts on macOS (Linux/Windows with `lsof`). One command tells you exactly what's running on any port — process name, PID, protocol, and state.

## Features

- **🔍 Scan** — Scan common dev port ranges (3000-3010, 4000-4010, 5000-5010, 8000-8010) for active ports
- **🔎 Check** — Get detailed info on a specific port: protocol, state, PID, process name, command line
- **🛑 Kill** — Kill the process on a port with one command (safe mode asks for confirmation)
- **📋 List** — View all listening ports grouped by protocol (TCP/UDP)
- **🔬 Find** — Search for all ports used by a specific process name (`portcheck find node`)
- **🎨 Beautiful Output** — Colorized, formatted tables with chalk and cli-table3
- **⚡ Fast** — Uses native `lsof` under the hood for instant results
- **🔒 Safe** — Confirmation prompts before killing processes; `--force` for automation

## Installation

```bash
# Run directly with npx (no install needed)
npx portcheck --help

# Install globally
npm install -g portcheck
portcheck --help
```

### From Source

```bash
git clone https://github.com/AFS-Agentics/portcheck.git
cd portcheck
npm install
npm run build
node dist/index.js --help
```

## Usage

### `portcheck scan`

Scan default port ranges and report which ports are in use:

```bash
portcheck scan
```

Scans: 3000-3010, 4000-4010, 5000-5010, 8000-8010 (plus 8080, 9090).

### `portcheck check <port>`

Get detailed information about a specific port:

```bash
portcheck check 3000
```

Shows: port number, protocol, state (LISTEN/ESTABLISHED), PID, process name, command line.

### `portcheck kill <port>`

Kill the process running on a specific port:

```bash
portcheck kill 3000          # Interactive — asks confirmation
portcheck kill 3000 --force  # Non-interactive — for scripts/CI
```

### `portcheck list`

List all ports currently in LISTEN state, grouped by protocol:

```bash
portcheck list
```

### `portcheck find <process-name>`

Find all ports being used by a specific process name:

```bash
portcheck find node
portcheck find python
portcheck find nginx
```

## Examples

```bash
# Quick scan for common dev ports
$ portcheck scan

  ✓ No ports in use in the scanned ranges.

  Scanned at: 2026-06-15T12:00:00.000Z
  Ranges: 3000-3010, 4000-4010, 5000-5010, 8000-8010

# Check a specific port
$ portcheck check 3000

  ✓ Port 3000 is free.

# Find all ports used by node
$ portcheck find node

  Found 2 port(s) used by "node":

  Port     Proto    State      PID      Process
  3000     tcp      LISTEN     74219    node
  3001     tcp      LISTEN     74219    node

# Kill a process on a port
$ portcheck kill 3000 --force
  ✓ Killed PID 74219 on port 3000.
```

## Technical Details

| Aspect | Detail |
|--------|--------|
| **Platform** | macOS (primary), Linux, Windows (requires `lsof`) |
| **Runtime** | Node.js ≥18 |
| **Language** | TypeScript (fully typed) |
| **Dependencies** | Commander, Chalk, cli-table3 |
| **Discovery** | Native `lsof` wrapper via `child_process` |
| **Output** | Colored, formatted tables with state/protocol grouping |

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run tests (48+ unit & integration tests)
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Run locally
node dist/index.js scan
```

## Project Status

Active development. v0.1.0 — initial release with all core commands.

## License

MIT — see [LICENSE](LICENSE).
