// ──────────────────────────────────────────────
// portcheck – Utils unit tests
// ──────────────────────────────────────────────

import { describe, it, expect } from 'vitest';
import {
  validatePort,
  parsePort,
  parseRange,
  portInRange,
  portInRanges,
  parseConnectionState,
  parseProtocol,
  collectScanPorts,
  PortCheckError,
  DEFAULT_RANGES,
  DEFAULT_SINGLE_PORTS,
} from '../src/utils.js';
import { PortRange } from '../src/types.js';

describe('validatePort', () => {
  it('accepts valid ports', () => {
    expect(validatePort(1)).toBe(1);
    expect(validatePort(80)).toBe(80);
    expect(validatePort(443)).toBe(443);
    expect(validatePort(65535)).toBe(65535);
  });

  it('rejects ports below 1', () => {
    expect(() => validatePort(0)).toThrow(PortCheckError);
    expect(() => validatePort(-1)).toThrow(PortCheckError);
  });

  it('rejects ports above 65535', () => {
    expect(() => validatePort(65536)).toThrow(PortCheckError);
    expect(() => validatePort(99999)).toThrow(PortCheckError);
  });

  it('rejects non-integers', () => {
    expect(() => validatePort(3.14)).toThrow(PortCheckError);
    expect(() => validatePort(NaN)).toThrow(PortCheckError);
  });
});

describe('parsePort', () => {
  it('parses numeric strings', () => {
    expect(parsePort('80')).toBe(80);
    expect(parsePort('  8080  ')).toBe(8080);
    expect(parsePort('443')).toBe(443);
  });

  it('rejects non-numeric strings', () => {
    expect(() => parsePort('abc')).toThrow(PortCheckError);
    expect(() => parsePort('')).toThrow(PortCheckError);
    expect(() => parsePort('80a')).toThrow(PortCheckError);
  });

  it('rejects out of range', () => {
    expect(() => parsePort('0')).toThrow(PortCheckError);
    expect(() => parsePort('65536')).toThrow(PortCheckError);
  });
});

describe('parseRange', () => {
  it('parses valid ranges', () => {
    expect(parseRange('3000-3010')).toEqual({ start: 3000, end: 3010 });
    expect(parseRange('80-80')).toEqual({ start: 80, end: 80 });
  });

  it('trims whitespace', () => {
    expect(parseRange('  3000 - 3010  ')).toEqual({ start: 3000, end: 3010 });
  });

  it('rejects invalid formats', () => {
    expect(() => parseRange('3000')).toThrow(PortCheckError);
    expect(() => parseRange('3000-3010-3020')).toThrow(PortCheckError);
    expect(() => parseRange('abc-def')).toThrow(PortCheckError);
  });

  it('rejects inverted ranges', () => {
    expect(() => parseRange('3010-3000')).toThrow(PortCheckError);
  });

  it('rejects out-of-bounds ranges', () => {
    expect(() => parseRange('0-100')).toThrow(PortCheckError);
    expect(() => parseRange('65000-70000')).toThrow(PortCheckError);
  });
});

describe('portInRange', () => {
  const range: PortRange = { start: 3000, end: 3010 };

  it('returns true for ports inside the range', () => {
    expect(portInRange(3000, range)).toBe(true);
    expect(portInRange(3005, range)).toBe(true);
    expect(portInRange(3010, range)).toBe(true);
  });

  it('returns false for ports outside the range', () => {
    expect(portInRange(2999, range)).toBe(false);
    expect(portInRange(3011, range)).toBe(false);
    expect(portInRange(8080, range)).toBe(false);
  });
});

describe('portInRanges', () => {
  const ranges: PortRange[] = [
    { start: 3000, end: 3010 },
    { start: 8080, end: 8080 },
  ];

  it('returns true if port is in any range', () => {
    expect(portInRanges(3000, ranges)).toBe(true);
    expect(portInRanges(3005, ranges)).toBe(true);
    expect(portInRanges(8080, ranges)).toBe(true);
  });

  it('returns false if port is not in any range', () => {
    expect(portInRanges(2999, ranges)).toBe(false);
    expect(portInRanges(9090, ranges)).toBe(false);
  });
});

describe('parseConnectionState', () => {
  it('parses valid states', () => {
    expect(parseConnectionState('LISTEN')).toBe('LISTEN');
    expect(parseConnectionState('ESTABLISHED')).toBe('ESTABLISHED');
    expect(parseConnectionState('TIME_WAIT')).toBe('TIME_WAIT');
  });

  it('normalizes case', () => {
    expect(parseConnectionState('listen')).toBe('LISTEN');
    expect(parseConnectionState('Listen')).toBe('LISTEN');
  });

  it('returns UNKNOWN for null/empty', () => {
    expect(parseConnectionState(null)).toBe('UNKNOWN');
    expect(parseConnectionState('')).toBe('UNKNOWN');
  });

  it('returns UNKNOWN for unrecognized states', () => {
    expect(parseConnectionState('BOGUS')).toBe('UNKNOWN');
  });
});

describe('parseProtocol', () => {
  it('parses common protocols', () => {
    expect(parseProtocol('TCP')).toBe('tcp');
    expect(parseProtocol('tcp')).toBe('tcp');
    expect(parseProtocol('UDP')).toBe('udp');
    expect(parseProtocol('TCPv6')).toBe('tcp6');
    expect(parseProtocol('tcp6')).toBe('tcp6');
  });

  it('returns unknown for unrecognized', () => {
    expect(parseProtocol(null)).toBe('unknown');
    expect(parseProtocol('SCTP')).toBe('unknown');
    expect(parseProtocol('')).toBe('unknown');
  });
});

describe('collectScanPorts', () => {
  it('collects ports from ranges and singles', () => {
    const ranges: PortRange[] = [{ start: 5, end: 7 }];
    const singles = [8080];
    const result = collectScanPorts(ranges, singles);
    expect(result).toEqual([5, 6, 7, 8080]);
  });

  it('deduplicates', () => {
    const ranges: PortRange[] = [{ start: 3000, end: 3005 }];
    const singles = [3000, 8080];
    const result = collectScanPorts(ranges, singles);
    expect(result).toEqual([3000, 3001, 3002, 3003, 3004, 3005, 8080]);
  });

  it('returns sorted results', () => {
    const ranges: PortRange[] = [{ start: 10, end: 8 }]; // empty due to inverted? No, inverted range
    // Actually let's just test with valid
    const result = collectScanPorts(
      [{ start: 100, end: 102 }],
      [50, 200],
    );
    expect(result).toEqual([50, 100, 101, 102, 200]);
  });
});

describe('default constants', () => {
  it('DEFAULT_RANGES covers the expected ranges', () => {
    expect(DEFAULT_RANGES).toEqual([
      { start: 3000, end: 3010 },
      { start: 4000, end: 4010 },
      { start: 5000, end: 5010 },
      { start: 8000, end: 8010 },
    ]);
  });

  it('DEFAULT_SINGLE_PORTS includes 8080 and 9090', () => {
    expect(DEFAULT_SINGLE_PORTS).toEqual([8080, 9090]);
  });
});
