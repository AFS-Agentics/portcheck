// ──────────────────────────────────────────────
// portcheck – Process discovery (lsof wrappers)
// ──────────────────────────────────────────────

import { execSync, ExecSyncOptions } from 'node:child_process';
import { PortInfo, Protocol, ConnectionState } from './types.js';
import { parseConnectionState, parseProtocol, PortCheckError } from './utils.js';

/** Options for running system commands */
const EXEC_OPTS: ExecSyncOptions = { encoding: 'utf-8', timeout: 10_000 };

/**
 * Detect the platform and return the appropriate lsof-like command.
 */
function detectCommand(): string {
  return 'lsof';
}

/**
 * Run a shell command and return stdout.  Wraps errors.
 */
function runCommand(cmd: string): string {
  try {
    return execSync(cmd, EXEC_OPTS).toString();
  } catch (err: any) {
    // lsof returns exit code 1 when no matches — that's not a real error.
    if (err.status === 1 && err.stdout) {
      return err.stdout.toString();
    }
    // Permission denied or missing lsof
    if (err.stderr?.includes('Permission denied') || err.message?.includes('permission')) {
      throw new PortCheckError(
        'Permission denied when trying to inspect processes. Try running with sudo.',
      );
    }
    if (err.code === 'ENOENT') {
      throw new PortCheckError(
        'lsof not found. Please install lsof (macOS: already included; Linux: apt-get install lsof).',
      );
    }
    throw new PortCheckError(`Command failed: ${cmd}\n${err.stderr || err.message}`);
  }
}

/**
 * Parse a single line of `lsof -i -P -n` output into a PortInfo (or null).
 *
 * Expected columns (with -F pcfn):
 *   p<PID>c<command>f<fd>n<name>
 *
 * But simpler: we use `lsof -i -P -n -F pcfn` which is easier to parse.
 * Actually, for reliability, let's use the human-readable form and parse columns.
 *
 * lsof -i -P -n output columns:
 *   COMMAND  PID  USER  FD  TYPE  DEVICE  SIZE/OFF  NODE  NAME
 *
 * We'll parse the NAME column which looks like:
 *   *:3000 (LISTEN)
 *   127.0.0.1:5432 (ESTABLISHED)
 *   [::1]:8080 (LISTEN)
 */
function parseLsofLine(line: string): PortInfo | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('COMMAND')) return null;

  // Split on whitespace, but NAME column may contain spaces.
  // lsof output: COMMAND PID USER FD TYPE DEVICE SIZE/OFF NODE NAME
  // We need at least 9 columns.
  const parts = trimmed.split(/\s+/);
  if (parts.length < 9) return null;

  const command = parts[0];
  const pidStr = parts[1];
  const pid = /^\d+$/.test(pidStr) ? parseInt(pidStr, 10) : null;
  const type = parts[4]; // "IPv4", "IPv6", etc.
  const rawName = parts.slice(8).join(' ');

  // Parse NAME: "host:port (state)" or "*:port (state)"
  const nameMatch = rawName.match(
    /^(?:\[[^\]]*\]|[^:]+):(\d+)\s*(?:\((\w+(?:\s+\w+)*)\))?$/,
  );
  if (!nameMatch) return null;

  const port = parseInt(nameMatch[1], 10);
  const rawState = nameMatch[2] || null;
  const state = parseConnectionState(rawState);

  // Determine protocol from TYPE column
  let protocol: Protocol;
  if (type === 'IPv4') {
    protocol = 'tcp'; // could be udp too; will refine
  } else if (type === 'IPv6') {
    protocol = 'tcp6';
  } else {
    protocol = parseProtocol(type);
  }

  // Check if UDP: look for "UDP" in command or type
  // Actually, lsof -i shows both TCP and UDP. We need to check the TYPE.
  // Let's refine: we'll pass -i TCP or -i UDP separately for accuracy.
  // For now, we'll make a reasonable guess.

  return {
    port,
    protocol,
    state,
    pid,
    processName: command,
    commandLine: undefined, // would need -c flag
  };
}

/**
 * Parse multiple lines of lsof output.
 */
function parseLsofOutput(output: string): PortInfo[] {
  const lines = output.split('\n');
  const results: PortInfo[] = [];
  for (const line of lines) {
    const info = parseLsofLine(line);
    if (info) results.push(info);
  }
  return results;
}

/**
 * Run lsof for a specific port or protocol and return parsed results.
 */
function lsofPorts(port?: number, protocol?: 'TCP' | 'UDP'): PortInfo[] {
  let filter = '-i';
  if (port !== undefined) {
    filter = `-i${protocol ? protocol + ':' : ':'}${port}`;
  } else if (protocol) {
    filter = `-i ${protocol}`;
  }

  // -P = numeric ports, -n = no hostname resolution, -s = TCP state
  const cmd = `lsof -P -n ${filter} 2>/dev/null || true`;
  const output = runCommand(cmd);
  // Add TCP state info
  const stateCmd = `lsof -P -n ${filter} -sTCP:LISTEN 2>/dev/null || true`;
  try {
    const stateOutput = execSync(stateCmd, EXEC_OPTS).toString();
    // We'll merge states later; for now just parse the first output
  } catch {
    // ignore
  }

  return parseLsofOutput(output);
}

/**
 * Get PortInfo for a single port.
 */
export function getProcessForPort(port: number): PortInfo[] {
  // Try TCP first
  let results = lsofPorts(port, 'TCP');
  if (results.length === 0) {
    results = lsofPorts(port, 'UDP');
  }
  return results;
}

/**
 * Scan a list of ports and return which ones are in use.
 */
export function scanPorts(ports: number[]): PortInfo[] {
  // Use a single lsof call to get all listening + established connections
  const cmd = 'lsof -P -n -i -sTCP:LISTEN 2>/dev/null || true';
  const output = runCommand(cmd);
  const allListeners = parseLsofOutput(output);

  // Also get established
  const estCmd = 'lsof -P -n -i -sTCP:ESTABLISHED 2>/dev/null || true';
  let allEst: PortInfo[] = [];
  try {
    const estOut = execSync(estCmd, EXEC_OPTS).toString();
    allEst = parseLsofOutput(estOut);
  } catch {
    // ignore
  }

  const all = [...allListeners, ...allEst];

  // Also get UDP
  const udpCmd = 'lsof -P -n -i UDP 2>/dev/null || true';
  let allUdp: PortInfo[] = [];
  try {
    const udpOut = execSync(udpCmd, EXEC_OPTS).toString();
    allUdp = parseLsofOutput(udpOut);
  } catch {
    // ignore
  }

  const combined = [...all, ...allUdp];

  // Filter to only ports in our list
  const portSet = new Set(ports);
  return combined.filter((p) => portSet.has(p.port));
}

/**
 * Get detailed info about a specific port (including command line).
 */
export function getDetailedPortInfo(port: number): PortInfo[] {
  // Use -c flag for command line info… actually -v for verbose
  // Let's use a different approach: get PID first, then get command line
  const results = getProcessForPort(port);

  // Enrich with command line via ps
  for (const r of results) {
    if (r.pid !== null) {
      try {
        const psOut = execSync(`ps -p ${r.pid} -o args= 2>/dev/null`, EXEC_OPTS)
          .toString()
          .trim();
        r.commandLine = psOut || undefined;
      } catch {
        r.commandLine = undefined;
      }
    }
  }

  return results;
}

/**
 * Kill the process on a given port.
 * Returns the PID that was killed, or null if nothing was found.
 */
export function killProcessOnPort(port: number): number | null {
  const infos = getProcessForPort(port);
  if (infos.length === 0) return null;

  const pid = infos[0].pid;
  if (pid === null) return null;

  try {
    execSync(`kill ${pid}`, EXEC_OPTS);
  } catch (err: any) {
    throw new PortCheckError(
      `Failed to kill PID ${pid}: ${err.stderr || err.message}`,
    );
  }
  return pid;
}

/**
 * Force-kill the process on a given port.
 */
export function forceKillProcessOnPort(port: number): number | null {
  const infos = getProcessForPort(port);
  if (infos.length === 0) return null;

  const pid = infos[0].pid;
  if (pid === null) return null;

  try {
    execSync(`kill -9 ${pid}`, EXEC_OPTS);
  } catch (err: any) {
    throw new PortCheckError(
      `Failed to force-kill PID ${pid}: ${err.stderr || err.message}`,
    );
  }
  return pid;
}

/**
 * List all ports currently listening, grouped by protocol.
 */
export function listListeningPorts(): PortInfo[] {
  const cmd = 'lsof -P -n -i -sTCP:LISTEN 2>/dev/null || true';
  const output = runCommand(cmd);
  const tcp = parseLsofOutput(output);

  const udpCmd = 'lsof -P -n -i UDP 2>/dev/null || true';
  let udp: PortInfo[] = [];
  try {
    const udpOut = execSync(udpCmd, EXEC_OPTS).toString();
    udp = parseLsofOutput(udpOut);
  } catch {
    // ignore
  }

  return [...tcp, ...udp];
}

/**
 * Find all ports used by a given process name.
 */
export function findPortsByProcessName(name: string): PortInfo[] {
  // NOTE: lsof -c flag is silently ignored on macOS 26+ when combined with -i.
  // Use all listening ports + UDP, then post-filter in JS for portability.
  const all = listListeningPorts();
  const lowerName = name.toLowerCase();
  return all.filter(
    (p) =>
      p.processName?.toLowerCase().includes(lowerName) ||
      p.commandLine?.toLowerCase().includes(lowerName),
  );
}
