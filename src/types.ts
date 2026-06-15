// ──────────────────────────────────────────────
// portcheck – Type definitions
// ──────────────────────────────────────────────

/** Protocol type */
export type Protocol = 'tcp' | 'udp' | 'tcp6' | 'udp6' | 'unknown';

/** Connection state from lsof / netstat */
export type ConnectionState =
  | 'LISTEN'
  | 'ESTABLISHED'
  | 'TIME_WAIT'
  | 'CLOSE_WAIT'
  | 'CLOSING'
  | 'FIN_WAIT_1'
  | 'FIN_WAIT_2'
  | 'LAST_ACK'
  | 'SYN_SENT'
  | 'SYN_RCVD'
  | 'NONE'
  | 'UNKNOWN';

/** A single discovered port entry */
export interface PortInfo {
  port: number;
  protocol: Protocol;
  state: ConnectionState;
  pid: number | null;
  processName: string;
  commandLine?: string;
  user?: string;
}

/** Result for the `scan` command */
export interface ScanResult {
  scannedRanges: PortRange[];
  usedPorts: PortInfo[];
  timestamp: string;
}

/** A range of ports [start … end] */
export interface PortRange {
  start: number;
  end: number;
}

/** Options controlling how we scan */
export interface ScanOptions {
  /** Single ports to check (in addition to ranges) */
  singlePorts?: number[];
  /** Whether to show raw / verbose output */
  verbose?: boolean;
}

/** Options for `check` command */
export interface CheckOptions {
  port: number;
  verbose?: boolean;
}

/** Options for `kill` command */
export interface KillOptions {
  port: number;
  force?: boolean;
}

/** Options for `list` command */
export interface ListOptions {
  protocol?: Protocol;
}

/** Options for `find` command */
export interface FindOptions {
  processName: string;
}
