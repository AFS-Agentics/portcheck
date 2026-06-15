#!/usr/bin/env node

// ──────────────────────────────────────────────
// portcheck – CLI entry point
// ──────────────────────────────────────────────

import { program } from 'commander';
import chalk from 'chalk';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import { parsePort, validatePort, PortCheckError } from './utils.js';
import { scan, scanDefault } from './scanner.js';
import {
  getDetailedPortInfo,
  killProcessOnPort,
  forceKillProcessOnPort,
  listListeningPorts,
  findPortsByProcessName,
} from './process.js';
import {
  formatScanResult,
  formatCheckResult,
  formatListResult,
  formatFindResult,
  formatKillResult,
} from './formatter.js';

// ── Read package version ─────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
let pkgVersion = '1.0.0';
try {
  const pkgPath = resolve(__dirname, '..', 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
  pkgVersion = pkg.version || pkgVersion;
} catch {
  // fallback
}

// ── Main program ─────────────────────────────
program
  .name('portcheck')
  .description(
    chalk.bold('🔌 portcheck') +
      ' — Diagnose port conflicts and find what\'s running on your machine.',
  )
  .version(pkgVersion)
  .helpOption('-h, --help', 'Display help for command')
  .addHelpText(
    'after',
    `
Examples:
  ${chalk.cyan('portcheck scan')}               Scan default port ranges for conflicts
  ${chalk.cyan('portcheck check 3000')}         Check detailed info on port 3000
  ${chalk.cyan('portcheck kill 3000')}          Kill process on port 3000 (with confirmation)
  ${chalk.cyan('portcheck kill 3000 --force')}  Force-kill process on port 3000
  ${chalk.cyan('portcheck list')}               List all listening ports
  ${chalk.cyan('portcheck find node')}          Find all ports used by "node" processes

Documentation: ${chalk.dim('https://github.com/afs-agentics/portcheck')}
`,
  );

// ── scan ─────────────────────────────────────
program
  .command('scan')
  .description('Scan default port ranges for active ports')
  .helpOption('-h, --help', 'Display help for scan')
  .action(() => {
    try {
      const result = scanDefault();
      console.log(formatScanResult(result));
    } catch (err) {
      handleError(err);
    }
  });

// ── check ────────────────────────────────────
program
  .command('check')
  .description('Check detailed info for a specific port')
  .argument('<port>', 'Port number to check')
  .helpOption('-h, --help', 'Display help for check')
  .action((portRaw: string) => {
    try {
      const port = parsePort(portRaw);
      const infos = getDetailedPortInfo(port);
      console.log(formatCheckResult(port, infos));
    } catch (err) {
      handleError(err);
    }
  });

// ── kill ─────────────────────────────────────
program
  .command('kill')
  .description('Kill the process on a specific port')
  .argument('<port>', 'Port number to free')
  .option('-f, --force', 'Force-kill (SIGKILL) without confirmation')
  .helpOption('-h, --help', 'Display help for kill')
  .action((portRaw: string, options: { force?: boolean }) => {
    try {
      const port = parsePort(portRaw);

      // First, show what's running
      const infos = getDetailedPortInfo(port);
      if (infos.length === 0) {
        console.log(formatKillResult(port, null, false));
        return;
      }

      // If not --force, show info and ask for confirmation
      if (!options.force) {
        console.log(formatCheckResult(port, infos));
        console.log(chalk.yellow(`  ⚠  About to kill PID ${infos[0].pid} (${infos[0].processName}) on port ${port}`));
        console.log(chalk.yellow('  Use --force to skip this confirmation.\n'));

        // Since we're in a non-interactive context, we require --force
        // (nodemon/cron jobs can't ask for stdin)
        console.log(chalk.red('  ✗ Confirmation required. Use --force to kill without prompting.'));
        process.exit(1);
      }

      const pid = options.force
        ? forceKillProcessOnPort(port)
        : killProcessOnPort(port);

      console.log(formatKillResult(port, pid, options.force ?? false));
    } catch (err) {
      handleError(err);
    }
  });

// ── list ─────────────────────────────────────
program
  .command('list')
  .description('List all ports currently listening, grouped by protocol')
  .helpOption('-h, --help', 'Display help for list')
  .action(() => {
    try {
      const infos = listListeningPorts();
      console.log(formatListResult(infos));
    } catch (err) {
      handleError(err);
    }
  });

// ── find ─────────────────────────────────────
program
  .command('find')
  .description('Find all ports used by a specific process name')
  .argument('<process-name>', 'Process name to search for (e.g., node, python, nginx)')
  .helpOption('-h, --help', 'Display help for find')
  .action((processName: string) => {
    try {
      const infos = findPortsByProcessName(processName);
      console.log(formatFindResult(processName, infos));
    } catch (err) {
      handleError(err);
    }
  });

// ── Error handler ────────────────────────────
function handleError(err: unknown): void {
  if (err instanceof PortCheckError) {
    console.error(chalk.red(`\n  ✗ Error: ${err.message}\n`));
  } else if (err instanceof Error) {
    console.error(chalk.red(`\n  ✗ Unexpected error: ${err.message}\n`));
  } else {
    console.error(chalk.red(`\n  ✗ Unknown error: ${String(err)}\n`));
  }
  process.exit(1);
}

// ── Parse ────────────────────────────────────
program.parse(process.argv);
