// ──────────────────────────────────────────────
// portcheck – Port scanning logic
// ──────────────────────────────────────────────

import { PortInfo, PortRange, ScanResult } from './types.js';
import { scanPorts } from './process.js';
import { DEFAULT_RANGES, DEFAULT_SINGLE_PORTS, collectScanPorts } from './utils.js';

/**
 * Scan default port ranges and return results.
 */
export function scanDefault(): ScanResult {
  const ports = collectScanPorts(DEFAULT_RANGES, DEFAULT_SINGLE_PORTS);
  return scan(ports);
}

/**
 * Scan a custom list of ports.
 */
export function scan(ports: number[]): ScanResult {
  const usedPorts = scanPorts(ports);
  return {
    scannedRanges: DEFAULT_RANGES,
    usedPorts,
    timestamp: new Date().toISOString(),
  };
}
