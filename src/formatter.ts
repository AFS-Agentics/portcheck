// ──────────────────────────────────────────────
// portcheck – Output formatting
// ──────────────────────────────────────────────

import chalk from 'chalk';
import Table from 'cli-table3';
import { PortInfo, ScanResult } from './types.js';

/**
 * Format a ScanResult for display.
 */
export function formatScanResult(result: ScanResult): string {
  const lines: string[] = [];
  lines.push(chalk.bold.cyan('\n┌─ portcheck scan ─────────────────────────────┐'));
  lines.push('');

  if (result.usedPorts.length === 0) {
    lines.push(chalk.green('  ✓ No ports in use in the scanned ranges.'));
  } else {
    lines.push(chalk.yellow(`  Found ${result.usedPorts.length} active port(s):\n`));
    lines.push(formatPortTable(result.usedPorts));
  }

  lines.push('');
  lines.push(chalk.dim(`  Scanned at: ${result.timestamp}`));
  lines.push(chalk.dim(`  Ranges: ${result.scannedRanges.map((r) => `${r.start}-${r.end}`).join(', ')}`));
  lines.push(chalk.bold.cyan('└──────────────────────────────────────────────┘'));
  lines.push('');
  return lines.join('\n');
}

/**
 * Format a detailed port check result.
 */
export function formatCheckResult(port: number, infos: PortInfo[]): string {
  const lines: string[] = [];
  lines.push(chalk.bold.cyan(`\n┌─ portcheck check ${port} ─────────────────────┐`));
  lines.push('');

  if (infos.length === 0) {
    lines.push(chalk.green(`  ✓ Port ${port} is free.`));
  } else {
    lines.push(chalk.yellow(`  Port ${port} is in use:\n`));

    for (const info of infos) {
      lines.push(formatInfoBlock(info));
    }
  }

  lines.push(chalk.bold.cyan('└──────────────────────────────────────────────┘'));
  lines.push('');
  return lines.join('\n');
}

/**
 * Format a list of listening ports.
 */
export function formatListResult(infos: PortInfo[]): string {
  const lines: string[] = [];
  lines.push(chalk.bold.cyan('\n┌─ portcheck list ─────────────────────────────┐'));
  lines.push('');

  if (infos.length === 0) {
    lines.push(chalk.green('  No ports are currently listening.'));
  } else {
    lines.push(chalk.yellow(`  ${infos.length} listening port(s):\n`));

    // Group by protocol
    const tcp = infos.filter((i) => i.protocol === 'tcp' || i.protocol === 'tcp6');
    const udp = infos.filter((i) => i.protocol === 'udp' || i.protocol === 'udp6');

    if (tcp.length > 0) {
      lines.push(chalk.bold('  TCP:\n'));
      lines.push(formatPortTable(tcp));
    }
    if (udp.length > 0) {
      lines.push(chalk.bold('  UDP:\n'));
      lines.push(formatPortTable(udp));
    }
  }

  lines.push(chalk.bold.cyan('└──────────────────────────────────────────────┘'));
  lines.push('');
  return lines.join('\n');
}

/**
 * Format find results.
 */
export function formatFindResult(processName: string, infos: PortInfo[]): string {
  const lines: string[] = [];
  lines.push(chalk.bold.cyan(`\n┌─ portcheck find "${processName}" ─────────────┐`));
  lines.push('');

  if (infos.length === 0) {
    lines.push(chalk.green(`  No ports found for process "${processName}".`));
  } else {
    lines.push(chalk.yellow(`  Found ${infos.length} port(s) used by "${processName}":\n`));
    lines.push(formatPortTable(infos));
  }

  lines.push(chalk.bold.cyan('└──────────────────────────────────────────────┘'));
  lines.push('');
  return lines.join('\n');
}

/**
 * Format a kill confirmation result.
 */
export function formatKillResult(port: number, pid: number | null, force: boolean): string {
  const lines: string[] = [];
  lines.push(chalk.bold.cyan(`\n┌─ portcheck kill ${port} ─────────────────────┐`));
  lines.push('');

  if (pid === null) {
    lines.push(chalk.yellow(`  Nothing is running on port ${port}. Nothing to kill.`));
  } else {
    lines.push(chalk.red(`  ✓ Killed process PID ${pid} on port ${port}${force ? ' (force)' : ''}`));
  }

  lines.push(chalk.bold.cyan('└──────────────────────────────────────────────┘'));
  lines.push('');
  return lines.join('\n');
}

/**
 * Format a table of PortInfo entries.
 */
export function formatPortTable(infos: PortInfo[]): string {
  const table = new Table({
    head: [
      chalk.bold('Port'),
      chalk.bold('Proto'),
      chalk.bold('State'),
      chalk.bold('PID'),
      chalk.bold('Process'),
    ],
    style: { head: [], border: ['gray'] },
    colWidths: [8, 8, 14, 10, 20],
  });

  for (const info of infos) {
    const stateColored = colorState(info.state);
    const protocolColored = colorProtocol(info.protocol);
    table.push([
      String(info.port),
      protocolColored,
      stateColored,
      info.pid !== null ? String(info.pid) : chalk.dim('-'),
      info.processName || chalk.dim('?'),
    ]);
  }

  return table.toString();
}

/**
 * Render a full detail block for a single PortInfo.
 */
export function formatInfoBlock(info: PortInfo): string {
  const lines: string[] = [];

  lines.push(`  ${chalk.bold('Port:')}       ${info.port}`);
  lines.push(`  ${chalk.bold('Protocol:')}   ${colorProtocol(info.protocol)}`);
  lines.push(`  ${chalk.bold('State:')}      ${colorState(info.state)}`);
  lines.push(`  ${chalk.bold('PID:')}        ${info.pid !== null ? info.pid : chalk.dim('unknown')}`);
  lines.push(`  ${chalk.bold('Process:')}    ${info.processName || chalk.dim('unknown')}`);
  if (info.commandLine) {
    lines.push(`  ${chalk.bold('Command:')}    ${chalk.dim(info.commandLine)}`);
  }
  if (info.user) {
    lines.push(`  ${chalk.bold('User:')}       ${info.user}`);
  }
  lines.push('');

  return lines.join('\n');
}

/**
 * Color-code a connection state.
 */
function colorState(state: string): string {
  switch (state) {
    case 'LISTEN':
      return chalk.green(state);
    case 'ESTABLISHED':
      return chalk.cyan(state);
    case 'TIME_WAIT':
      return chalk.yellow(state);
    default:
      return chalk.dim(state);
  }
}

/**
 * Color-code a protocol.
 */
function colorProtocol(protocol: string): string {
  switch (protocol) {
    case 'tcp':
    case 'tcp6':
      return chalk.blue(protocol);
    case 'udp':
    case 'udp6':
      return chalk.magenta(protocol);
    default:
      return chalk.dim(protocol);
  }
}
