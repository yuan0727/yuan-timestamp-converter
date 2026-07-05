export type TimestampUnit = 'auto' | 'seconds' | 'milliseconds';

export interface ParsedTimestamp {
  original: string;
  milliseconds: number;
  unit: Exclude<TimestampUnit, 'auto'>;
  iso: string;
  local: string;
  beijing: string;
  utc: string;
  relative: string;
}

export interface ParseFailure {
  original: string;
  message: string;
}

export interface BatchResult {
  parsed: ParsedTimestamp[];
  failed: ParseFailure[];
}

export interface TimeParts {
  seconds: number;
  milliseconds: number;
  iso: string;
  local: string;
  beijing: string;
  utc: string;
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

const BEIJING_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

const UTC_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'UTC',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

function normalizeFormatted(value: string): string {
  return value.replace(/\//g, '-').replace(/\s/g, ' ');
}

function formatDate(date: Date, formatter: Intl.DateTimeFormat): string {
  return normalizeFormatted(formatter.format(date));
}

function assertValidDate(date: Date, original: string): void {
  if (Number.isNaN(date.getTime())) {
    throw new Error(`无法识别时间：${original}`);
  }
}

export function inferTimestampUnit(value: string): Exclude<TimestampUnit, 'auto'> {
  const digits = value.replace(/[^\d]/g, '');
  return digits.length >= 13 ? 'milliseconds' : 'seconds';
}

export function toMilliseconds(value: string, unit: TimestampUnit = 'auto'): number {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('请输入时间戳');
  }

  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`不是有效数字时间戳：${value}`);
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) {
    throw new Error(`时间戳超出可处理范围：${value}`);
  }

  const actualUnit = unit === 'auto' ? inferTimestampUnit(trimmed) : unit;
  return actualUnit === 'seconds' ? Math.round(numeric * 1000) : Math.round(numeric);
}

export function describeRelative(milliseconds: number, now = Date.now()): string {
  const diff = milliseconds - now;
  const abs = Math.abs(diff);
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const year = 365 * day;

  const units = [
    { label: '年', value: year },
    { label: '天', value: day },
    { label: '小时', value: hour },
    { label: '分钟', value: minute },
    { label: '秒', value: 1000 }
  ];

  for (const unit of units) {
    if (abs >= unit.value) {
      const count = Math.round(abs / unit.value);
      return diff >= 0 ? `${count}${unit.label}后` : `${count}${unit.label}前`;
    }
  }

  return '刚刚';
}

export function parseTimestamp(value: string, unit: TimestampUnit = 'auto', now = Date.now()): ParsedTimestamp {
  const milliseconds = toMilliseconds(value, unit);
  const date = new Date(milliseconds);
  assertValidDate(date, value);
  return {
    original: value.trim(),
    milliseconds,
    unit: unit === 'auto' ? inferTimestampUnit(value) : unit,
    iso: date.toISOString(),
    local: formatDate(date, DATE_TIME_FORMAT),
    beijing: formatDate(date, BEIJING_FORMAT),
    utc: formatDate(date, UTC_FORMAT),
    relative: describeRelative(milliseconds, now)
  };
}

export function parseDateTime(value: string): ParsedTimestamp {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('请输入时间字符串');
  }
  const normalized = trimmed.includes('T') ? trimmed : trimmed.replace(/-/g, '/');
  const date = new Date(normalized);
  assertValidDate(date, value);
  return {
    original: trimmed,
    milliseconds: date.getTime(),
    unit: 'milliseconds',
    iso: date.toISOString(),
    local: formatDate(date, DATE_TIME_FORMAT),
    beijing: formatDate(date, BEIJING_FORMAT),
    utc: formatDate(date, UTC_FORMAT),
    relative: describeRelative(date.getTime())
  };
}

export function parseBatch(input: string, unit: TimestampUnit = 'auto', now = Date.now()): BatchResult {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: ParsedTimestamp[] = [];
  const failed: ParseFailure[] = [];

  for (const line of lines) {
    try {
      parsed.push(parseTimestamp(line, unit, now));
    } catch (error) {
      failed.push({
        original: line,
        message: error instanceof Error ? error.message : '转换失败'
      });
    }
  }

  return { parsed, failed };
}

export function getCurrentTimeParts(now = Date.now()): TimeParts {
  const date = new Date(now);
  return {
    seconds: Math.floor(now / 1000),
    milliseconds: now,
    iso: date.toISOString(),
    local: formatDate(date, DATE_TIME_FORMAT),
    beijing: formatDate(date, BEIJING_FORMAT),
    utc: formatDate(date, UTC_FORMAT)
  };
}

export function buildReport(results: ParsedTimestamp[]): string {
  return results
    .map(
      (item) =>
        [
          `原始输入：${item.original}`,
          `识别单位：${item.unit === 'seconds' ? '秒' : '毫秒'}`,
          `秒级时间戳：${Math.floor(item.milliseconds / 1000)}`,
          `毫秒级时间戳：${item.milliseconds}`,
          `本地时间：${item.local}`,
          `北京时间：${item.beijing}`,
          `UTC 时间：${item.utc}`,
          `ISO 8601：${item.iso}`,
          `相对现在：${item.relative}`
        ].join('\n')
    )
    .join('\n\n---\n\n');
}
