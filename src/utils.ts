// ──────────────────────────────────────────────
// portcheck – Utilities (validation, parsing)
// ──────────────────────────────────────────────

import { PortRange, PortInfo, ConnectionState, Protocol } from './types.js';

/**
 * Error thrown on invalid user input.
 */
export class PortCheckError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PortCheckError';
  }
}

/** Maximum valid port number */
export const MAX_PORT = 65_535;
/** Minimum valid port number */
export const MIN_PORT = 1;

/**
 * Validate a single port number.
 * Throws if out of range [1 … 65535].
 */
export function validatePort(port: number): number {
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new PortCheckError(
      `Invalid port: ${port}. Must be an integer between ${MIN_PORT} and ${MAX_PORT}.`,
    );
  }
  return port;
}

/**
 * Parse a string into a port number.
 * Accepts "80", "  8080 ", etc.
 */
export function parsePort(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new PortCheckError(`Invalid port value: "${raw}". Must be a numeric string.`);
  }
  const n = parseInt(trimmed, 10);
  return validatePort(n);
}

/**
 * Parse a range string like "3000-3010" into a PortRange.
 * Throws if format is bad or ranges are inverted.
 */
export function parseRange(raw: string): PortRange {
  const parts = raw.split('-').map((s) => s.trim());
  if (parts.length !== 2) {
    throw new PortCheckError(`Invalid range format: "${raw}". Expected "START-END".`);
  }
  const start = parseInt(parts[0], 10);
  const end = parseInt(parts[1], 10);
  if (isNaN(start) || isNaN(end)) {
    throw new PortCheckError(`Invalid range: "${raw}". Both ends must be numeric.`);
  }
  validatePort(start);
  validatePort(end);
  if (start > end) {
    throw new PortCheckError(`Invalid range: start (${start}) > end (${end}).`);
  }
  return { start, end };
}

/**
 * Default port ranges to scan.
 */
export const DEFAULT_RANGES: PortRange[] = [
  { start: 3000, end: 3010 },
  { start: 4000, end: 4010 },
  { start: 5000, end: 5010 },
  { start: 8000, end: 8010 },
];

export const DEFAULT_SINGLE_PORTS: number[] = [8080, 9090];

/**
 * Check whether a port falls within a range (inclusive).
 */
export function portInRange(port: number, range: PortRange): boolean {
  return port >= range.start && port <= range.end;
}

/**
 * Check if a port falls within any of the given ranges.
 */
export function portInRanges(port: number, ranges: PortRange[]): boolean {
  return ranges.some((r) => portInRange(port, r));
}

/**
 * Parse the state column from `lsof` into a normalized ConnectionState.
 */
export function parseConnectionState(raw: string | null): ConnectionState {
  if (!raw) return 'UNKNOWN';
  const upper = raw.trim().toUpperCase() as ConnectionState;
  const valid: ConnectionState[] = [
    'LISTEN', 'ESTABLISHED', 'TIME_WAIT', 'CLOSE_WAIT',
    'CLOSING', 'FIN_WAIT_1', 'FIN_WAIT_2', 'LAST_ACK',
    'SYN_SENT', 'SYN_RCVD', 'NONE', 'UNKNOWN',
  ];
  return valid.includes(upper) ? upper : 'UNKNOWN';
}

/**
 * Parse protocol string from lsof ("TCP", "TCPv6", "UDP", etc.).
 */
export function parseProtocol(raw: string | null): Protocol {
  if (!raw) return 'unknown';
  const lower = raw.trim().toLowerCase();
  if (lower === 'tcp') return 'tcp';
  if (lower === 'tcpv6' || lower === 'tcp6') return 'tcp6';
  if (lower === 'udp') return 'udp';
  if (lower === 'udpv6' || lower === 'udp6') return 'udp6';
  return 'unknown';
}

/**
 * Build a set of all port numbers to scan from ranges + single ports.
 */
export function collectScanPorts(
  ranges: PortRange[],
  singles: number[],
): number[] {
  const set = new Set<number>();
  for (const r of ranges) {
    for (let p = r.start; p <= r.end; p++) {
      set.add(p);
    }
  }
  for (const s of singles) {
    if (s >= MIN_PORT && s <= MAX_PORT) set.add(s);
  }
  return [...set].sort((a, b) => a - b);
}

/**
 * Format a list of port info objects into a compact summary string.
 */
export function formatSummary(infos: PortInfo[]): string {
  if (infos.length === 0) return 'No ports in use.';
  return `${infos.length} port(s) in use.`;
}
