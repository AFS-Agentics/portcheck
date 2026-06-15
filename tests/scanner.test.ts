// ──────────────────────────────────────────────
// portcheck – Scanner unit tests
// ──────────────────────────────────────────────

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { scan, scanDefault } from '../src/scanner.js';
import * as processModule from '../src/process.js';

describe('scanDefault', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a ScanResult with no used ports when none are found', () => {
    vi.spyOn(processModule, 'scanPorts').mockReturnValue([]);

    const result = scanDefault();
    expect(result.usedPorts).toEqual([]);
    expect(result.scannedRanges).toHaveLength(4);
    expect(result.timestamp).toBeDefined();
  });

  it('returns a ScanResult with used ports when found', () => {
    const mockInfo = {
      port: 3000,
      protocol: 'tcp' as const,
      state: 'LISTEN' as const,
      pid: 12345,
      processName: 'node',
    };
    vi.spyOn(processModule, 'scanPorts').mockReturnValue([mockInfo]);

    const result = scanDefault();
    expect(result.usedPorts).toHaveLength(1);
    expect(result.usedPorts[0]).toEqual(mockInfo);
    expect(result.timestamp).toBeDefined();
  });

  it('scans the correct default port ranges', () => {
    const spy = vi.spyOn(processModule, 'scanPorts').mockReturnValue([]);

    scanDefault();

    // Should have called scanPorts with the full set of default ports
    const calledWith = spy.mock.calls[0][0];
    expect(calledWith).toContain(3000);
    expect(calledWith).toContain(3010);
    expect(calledWith).toContain(4000);
    expect(calledWith).toContain(5000);
    expect(calledWith).toContain(8000);
    expect(calledWith).toContain(8080);
    expect(calledWith).toContain(9090);
  });
});

describe('scan', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a ScanResult for a custom list of ports', () => {
    vi.spyOn(processModule, 'scanPorts').mockReturnValue([]);

    const result = scan([80, 443]);
    expect(result.usedPorts).toEqual([]);
  });

  it('filters results to only the requested ports', () => {
    const mockInfo1 = { port: 80, protocol: 'tcp' as const, state: 'LISTEN' as const, pid: 1, processName: 'nginx' };
    const mockInfo2 = { port: 8080, protocol: 'tcp' as const, state: 'LISTEN' as const, pid: 2, processName: 'node' };

    vi.spyOn(processModule, 'scanPorts').mockImplementation((ports: number[]) => {
      // Return all matches that are in the port list
      return [mockInfo1, mockInfo2].filter((p) => ports.includes(p.port));
    });

    const result = scan([80]);
    expect(result.usedPorts).toHaveLength(1);
    expect(result.usedPorts[0].port).toBe(80);
  });
});
