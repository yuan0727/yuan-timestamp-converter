import { describe, expect, it } from 'vitest';
import {
  buildReport,
  getCurrentTimeParts,
  inferTimestampUnit,
  parseBatch,
  parseDateTime,
  parseTimestamp,
  toMilliseconds
} from '../src/lib/core/tool';

describe('timestamp converter core', () => {
  it('infers seconds and milliseconds', () => {
    expect(inferTimestampUnit('1720000000')).toBe('seconds');
    expect(inferTimestampUnit('1720000000000')).toBe('milliseconds');
  });

  it('converts seconds to milliseconds', () => {
    expect(toMilliseconds('1720000000')).toBe(1720000000000);
    expect(toMilliseconds('1720000000000')).toBe(1720000000000);
  });

  it('parses timestamp details', () => {
    const result = parseTimestamp('0', 'seconds', 0);
    expect(result.iso).toBe('1970-01-01T00:00:00.000Z');
    expect(result.utc).toContain('1970-01-01');
    expect(result.relative).toBe('刚刚');
  });

  it('parses date time strings', () => {
    const result = parseDateTime('1970-01-01 08:00:00');
    expect(Number.isFinite(result.milliseconds)).toBe(true);
    expect(result.unit).toBe('milliseconds');
  });

  it('handles batch success and failure', () => {
    const result = parseBatch('0\nabc\n1000', 'seconds', 0);
    expect(result.parsed).toHaveLength(2);
    expect(result.failed).toHaveLength(1);
  });

  it('creates current time parts and export report', () => {
    const current = getCurrentTimeParts(0);
    const parsed = parseTimestamp('0', 'seconds', 0);
    const report = buildReport([parsed]);

    expect(current.seconds).toBe(0);
    expect(current.iso).toBe('1970-01-01T00:00:00.000Z');
    expect(report).toContain('秒级时间戳：0');
  });
});
