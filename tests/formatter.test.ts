// ──────────────────────────────────────────────
// portcheck – Formatter unit tests
// ──────────────────────────────────────────────

import { describe, it, expect } from 'vitest';
import {
  formatScanResult,
  formatCheckResult,
  formatListResult,
  formatFindResult,
  formatKillResult,
  formatPortTable,
  formatInfoBlock,
} from '../src/formatter.js';
import { PortInfo, ScanResult } from '../src/types.js';

function makePortInfo(overrides: Partial<PortInfo> = {}): PortInfo {
  return {
    port: 3000,
    protocol: 'tcp',
    state: 'LISTEN',
    pid: 12345,
    processName: 'node',
    ...overrides,
  };
}

describe('formatScanResult', () => {
  it('reports when no ports are in use', () => {
    const result: ScanResult = {
      scannedRanges: [{ start: 3000, end: 3010 }],
      usedPorts: [],
      timestamp: '2026-01-01T00:00:00.000Z',
    };

    const output = formatScanResult(result);
    expect(output).toContain('No ports in use');
  });

  it('reports active ports when found', () => {
    const result: ScanResult = {
      scannedRanges: [{ start: 3000, end: 3010 }],
      usedPorts: [makePortInfo()],
      timestamp: '2026-01-01T00:00:00.000Z',
    };

    const output = formatScanResult(result);
    expect(output).toContain('Found 1 active port(s)');
    expect(output).toContain('3000');
  });

  it('includes the scan timestamp', () => {
    const result: ScanResult = {
      scannedRanges: [{ start: 3000, end: 3010 }],
      usedPorts: [],
      timestamp: '2026-06-15T12:00:00.000Z',
    };

    const output = formatScanResult(result);
    expect(output).toContain('2026-06-15T12:00:00.000Z');
  });
});

describe('formatCheckResult', () => {
  it('reports port is free when no infos', () => {
    const output = formatCheckResult(3000, []);
    expect(output).toContain('Port 3000 is free');
  });

  it('reports port is in use with details', () => {
    const infos = [makePortInfo()];
    const output = formatCheckResult(3000, infos);
    expect(output).toContain('Port 3000 is in use');
    expect(output).toContain('node');
    expect(output).toContain('12345');
  });

  it('handles multiple processes on same port', () => {
    const infos = [
      makePortInfo({ pid: 100, processName: 'node' }),
      makePortInfo({ pid: 200, processName: 'python' }),
    ];
    const output = formatCheckResult(3000, infos);
    expect(output).toContain('node');
    expect(output).toContain('python');
  });
});

describe('formatListResult', () => {
  it('shows message when no ports listening', () => {
    const output = formatListResult([]);
    expect(output).toContain('No ports are currently listening');
  });

  it('groups by TCP and UDP', () => {
    const infos = [
      makePortInfo({ port: 3000, protocol: 'tcp' }),
      makePortInfo({ port: 53, protocol: 'udp' }),
    ];
    const output = formatListResult(infos);
    expect(output).toContain('TCP');
    expect(output).toContain('UDP');
    expect(output).toContain('3000');
    expect(output).toContain('53');
  });
});

describe('formatFindResult', () => {
  it('reports when no ports found for process', () => {
    const output = formatFindResult('nginx', []);
    expect(output).toContain('No ports found for process');
    expect(output).toContain('nginx');
  });

  it('lists ports when found', () => {
    const infos = [makePortInfo({ port: 3000, processName: 'node' })];
    const output = formatFindResult('node', infos);
    expect(output).toContain('Found 1 port(s)');
    expect(output).toContain('node');
  });
});

describe('formatKillResult', () => {
  it('shows message when nothing is running on port', () => {
    const output = formatKillResult(3000, null, false);
    expect(output).toContain('Nothing is running on port 3000');
  });

  it('shows killed PID', () => {
    const output = formatKillResult(3000, 12345, false);
    expect(output).toContain('Killed process PID 12345');
  });

  it('indicates force kill', () => {
    const output = formatKillResult(3000, 12345, true);
    expect(output).toContain('force');
  });
});

describe('formatPortTable', () => {
  it('renders a table with port info', () => {
    const infos = [
      makePortInfo({ port: 3000, protocol: 'tcp', state: 'LISTEN', pid: 12345, processName: 'node' }),
      makePortInfo({ port: 8080, protocol: 'tcp', state: 'LISTEN', pid: 98765, processName: 'python' }),
    ];
    const table = formatPortTable(infos);
    expect(table).toContain('3000');
    expect(table).toContain('8080');
    expect(table).toContain('node');
    expect(table).toContain('python');
    expect(table).toContain('12345');
    expect(table).toContain('98765');
  });
});

describe('formatInfoBlock', () => {
  it('includes all provided fields', () => {
    const info = makePortInfo({
      port: 3000,
      protocol: 'tcp',
      state: 'LISTEN',
      pid: 12345,
      processName: 'node',
      commandLine: 'node server.js',
      user: 'alice',
    });
    const block = formatInfoBlock(info);
    expect(block).toContain('3000');
    expect(block).toContain('tcp');
    expect(block).toContain('LISTEN');
    expect(block).toContain('12345');
    expect(block).toContain('node');
    expect(block).toContain('node server.js');
    expect(block).toContain('alice');
  });

  it('handles missing optional fields gracefully', () => {
    const info = makePortInfo({ pid: null, commandLine: undefined, user: undefined });
    const block = formatInfoBlock(info);
    expect(block).toContain('3000');
    expect(block).not.toContain('Command:');
    expect(block).not.toContain('User:');
  });
});
