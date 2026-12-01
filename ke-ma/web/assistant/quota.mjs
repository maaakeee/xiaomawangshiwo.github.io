import { maxRequestMicros } from './openai.mjs';

const minuteMs = 60_000;
const dayMs = 86_400_000;

function configuredInteger(value, fallback) {
  if (value === undefined || value === '') return fallback;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number > 1_000_000) {
    throw new Error('invalid_quota_configuration');
  }
  return number;
}

export function readLimits(env) {
  return {
    perMinute: configuredInteger(env.PER_IP_MINUTE, 4),
    perDay: configuredInteger(env.GLOBAL_DAILY_REQUESTS, 60),
    perMonth: configuredInteger(env.GLOBAL_MONTHLY_REQUESTS, 600),
    budgetMicros: configuredInteger(env.MONTHLY_BUDGET_CENTS, 50) * 10_000,
  };
}

export function setupQuota(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS quota (
    key TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL,
    used INTEGER NOT NULL
  )`);
  sql.exec('CREATE INDEX IF NOT EXISTS quota_expires ON quota (expires_at)');
}

// Run synchronously inside a single transaction on the one shared ledger.
export function reserve(sql, now, client, limits) {
  const date = new Date(now);
  const minuteEnd = (Math.floor(now / minuteMs) + 1) * minuteMs;
  const dayEnd = (Math.floor(now / dayMs) + 1) * dayMs;
  const monthEnd = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  const windows = [
    { name: 'rate_limit', key: 'client:' + client, end: minuteEnd, amount: 1, limit: limits.perMinute },
    { name: 'daily_limit', key: 'day', end: dayEnd, amount: 1, limit: limits.perDay },
    { name: 'monthly_limit', key: 'month', end: monthEnd, amount: 1, limit: limits.perMonth },
    { name: 'budget_limit', key: 'budget', end: monthEnd, amount: maxRequestMicros, limit: limits.budgetMicros },
  ];

  sql.exec('DELETE FROM quota WHERE expires_at <= ?', now);
  for (const window of windows) {
    const current = sql.exec('SELECT used FROM quota WHERE key = ?', window.key).toArray()[0]?.used || 0;
    window.next = current + window.amount;
    if (window.next > window.limit) {
      return { allowed: false, code: window.name, retryAfter: Math.max(1, Math.ceil((window.end - now) / 1000)) };
    }
  }
  for (const window of windows) {
    sql.exec(`INSERT INTO quota (key, expires_at, used) VALUES (?, ?, ?)
      ON CONFLICT (key) DO UPDATE SET expires_at = excluded.expires_at, used = excluded.used`,
    window.key, window.end, window.next);
  }
  return {
    allowed: true,
    dailyRequests: windows[1].next,
    monthlyRequests: windows[2].next,
    monthlyReservedMicros: windows[3].next,
  };
}
