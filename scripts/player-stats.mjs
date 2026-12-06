#!/usr/bin/env node
/**
 * Pearl Loom — Nightly Player Stats (Cloudflare D1 -> README badges + one GitHub stats Issue)
 *
 * Runs from `.github/workflows/player-stats.yml` at 23:55 Europe/Berlin and writes into `--out` (a worktree of the
 * `stats` branch):
 *   - `badges/active-today.json`, `badges/players.json` — shields.io endpoint badges for the README
 *   - `history.json` — one aggregate row per Berlin day (newest first, at most 90 days)
 * and rewrites the body of the Issue labelled `player-stats` (an edit sends no notifications).
 *
 * The repo is public: only aggregate counts leave D1 (no names, no user ids). AI rivals (`ai-player-*`) are excluded.
 * Every query goes through `assertReadOnlySql`, so this job can never write to D1.
 * `device_tokens.last_seen_at` is overwritten on each visit, so a day's active count only exists until midnight:
 * that is why the snapshot runs at 23:55 Berlin (see `decideSnapshot`).
 *
 * Local dry run (read-only token in .env / .env.local, nothing written to GitHub):
 *   node scripts/player-stats.mjs --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_COSMETICS } from '../src/cosmetics.ts';
import { TRANSLATIONS } from '../src/i18n.ts';
import { assertReadOnlySql, parseEnvFile } from './inspect-leaderboard.mjs';
import { discoverDatabaseId, queryD1 } from './sync-feedback-to-github.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIME_ZONE = 'Europe/Berlin';
const DAY_MS = 86_400_000;
export const REGISTERED_MIN_LEVELS = 5;
export const HISTORY_MAX_DAYS = 90;
export const ISSUE_LABEL = 'player-stats';
const ISSUE_TITLE = '📊 Player stats (updated nightly)';
const HUMAN = "user_id NOT LIKE 'ai-player-%'";

// ---------------------------------------------------------------------------
// Berlin calendar days
// ---------------------------------------------------------------------------
const berlinFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Berlin wall clock at `ms`: `{ date: 'YYYY-MM-DD', hour, minute }`. */
export function berlinClock(ms) {
  const p = Object.fromEntries(berlinFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}

/** `YYYY-MM-DD` shifted by `days` calendar days. */
export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** UTC epoch ms of 00:00 Berlin time on `dateStr` (DST-safe; midnight never falls in a DST gap). */
export function berlinDayStartMs(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d);
  const offsetAt = (ms) => {
    const c = berlinClock(ms);
    const [cy, cm, cd] = c.date.split('-').map(Number);
    return Date.UTC(cy, cm - 1, cd, c.hour, c.minute) - Math.floor(ms / 60_000) * 60_000;
  };
  let start = wall - offsetAt(wall);
  start = wall - offsetAt(start);
  return start;
}

/**
 * Decides what this run does. GitHub cron runs at 21:55 and 22:55 UTC (23:55 Berlin in summer / winter) and can be
 * late, so:
 *   - Berlin 23:xx -> record today (replaces an earlier entry for today)
 *   - Berlin 00:xx-01:xx -> late run: record yesterday only if it is missing (slight over-count after midnight)
 *   - other hours -> skip (the other season's cron)
 *   - manual dispatch -> refresh badges + Issue with "today so far", history untouched
 */
export function decideSnapshot({ nowMs, manual = false, history = [] }) {
  const { date: today, hour } = berlinClock(nowMs);
  if (manual) return { action: 'live', day: today, late: false };
  if (hour === 23) return { action: 'record', day: today, late: false };
  if (hour === 0 || hour === 1) {
    const yesterday = addDays(today, -1);
    if (history.some((e) => e.day === yesterday)) return { action: 'skip', reason: `${yesterday} already recorded` };
    return { action: 'record', day: yesterday, late: true };
  }
  return { action: 'skip', reason: `Berlin ${String(hour).padStart(2, '0')}:xx is not the snapshot hour` };
}

/** Upserts one day (newest first, at most HISTORY_MAX_DAYS). A late snapshot never replaces an on-time one. */
export function mergeHistory(history, entry) {
  const existing = history.find((e) => e.day === entry.day);
  if (existing && entry.late && !existing.late) return [...history];
  return [entry, ...history.filter((e) => e.day !== entry.day)]
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
    .slice(0, HISTORY_MAX_DAYS);
}

// ---------------------------------------------------------------------------
// Metrics (aggregate SQL only; `runQuery(sql, params)` is D1 REST in production, node:sqlite in tests)
// ---------------------------------------------------------------------------
export const METRICS_SQL = `SELECT
  (SELECT COUNT(*) FROM users WHERE ${HUMAN}) AS total_players,
  (SELECT COUNT(*) FROM (SELECT user_id FROM scores WHERE ${HUMAN} GROUP BY user_id HAVING COUNT(*) >= ?3)) AS registered,
  (SELECT COUNT(DISTINCT user_id) FROM device_tokens WHERE ${HUMAN} AND last_seen_at >= ?1) AS active_today,
  (SELECT COUNT(*) FROM users WHERE ${HUMAN} AND created_at >= ?1) AS new_today,
  (SELECT COUNT(DISTINCT user_id) FROM device_tokens WHERE ${HUMAN} AND last_seen_at >= ?2 - ${7 * DAY_MS}) AS active_7d,
  (SELECT COUNT(DISTINCT user_id) FROM device_tokens WHERE ${HUMAN} AND last_seen_at >= ?2 - ${30 * DAY_MS}) AS active_30d,
  (SELECT COUNT(*) FROM (SELECT user_id FROM scores WHERE ${HUMAN} GROUP BY user_id HAVING COUNT(*) >= ?3) r
     WHERE EXISTS (SELECT 1 FROM device_tokens dt WHERE dt.user_id = r.user_id AND dt.last_seen_at >= ?2 - ${7 * DAY_MS})) AS registered_active_7d,
  (SELECT COUNT(*) FROM (SELECT user_id FROM device_tokens WHERE ${HUMAN} GROUP BY user_id HAVING COUNT(*) >= 2)) AS linked_device_players,
  (SELECT COUNT(*) FROM client_errors WHERE first_seen >= ?2 - ${7 * DAY_MS}) AS crash_new_7d,
  (SELECT COUNT(*) FROM client_errors WHERE last_seen >= ?2 - ${7 * DAY_MS}) AS crash_seen_7d,
  (SELECT COUNT(*) FROM feedback_reports WHERE status = 'pending') AS feedback_pending`;

export const COSMETICS_SQL = `SELECT j.value AS item, COUNT(*) AS owners
  FROM users u, json_each(u.owned_cosmetics) j
  WHERE u.${HUMAN}
  GROUP BY j.value
  ORDER BY owners DESC, item ASC`;

const COSMETIC_BY_ID = new Map(ALL_COSMETICS.map((c) => [c.id, c]));

/** Top `limit` owned cosmetics that cost stars (free starters/defaults are skipped), with English names. */
export function topPaidCosmetics(rows, limit = 5) {
  return rows
    .map((r) => ({ def: COSMETIC_BY_ID.get(String(r.item)), owners: Number(r.owners) }))
    .filter((r) => r.def && r.def.price > 0)
    .slice(0, limit)
    .map((r) => ({ id: r.def.id, name: TRANSLATIONS.en[r.def.nameKey] ?? r.def.id, price: r.def.price, owners: r.owners }));
}

export async function collectMetrics(runQuery, { dayStartMs, nowMs }) {
  const [row = {}] = await runQuery(assertReadOnlySql(METRICS_SQL), [dayStartMs, nowMs, REGISTERED_MIN_LEVELS]);
  const cosmetics = await runQuery(assertReadOnlySql(COSMETICS_SQL), []);
  const n = (k) => Number(row[k] ?? 0) || 0;
  return {
    activeToday: n('active_today'),
    newToday: n('new_today'),
    returningToday: Math.max(0, n('active_today') - n('new_today')),
    registered: n('registered'),
    totalPlayers: n('total_players'),
    active7d: n('active_7d'),
    active30d: n('active_30d'),
    registeredActive7d: n('registered_active_7d'),
    linkedDevicePlayers: n('linked_device_players'),
    crashNew7d: n('crash_new_7d'),
    crashSeen7d: n('crash_seen_7d'),
    feedbackPending: n('feedback_pending'),
    topCosmetics: topPaidCosmetics(cosmetics),
  };
}

/** The aggregate row kept in history.json (no extras that only matter "now"). */
export function toHistoryEntry(day, m, { late, nowMs }) {
  const entry = {
    day,
    activeToday: m.activeToday,
    newToday: m.newToday,
    returningToday: m.returningToday,
    registered: m.registered,
    totalPlayers: m.totalPlayers,
    active7d: m.active7d,
    active30d: m.active30d,
    takenAt: new Date(nowMs).toISOString(),
  };
  if (late) entry.late = true;
  return entry;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
/** shields.io endpoint badge JSON (https://shields.io/badges/endpoint-badge). */
export function buildBadge(label, value) {
  return { schemaVersion: 1, label, message: String(value), color: 'f5a623' };
}

function fmtBerlin(ms) {
  const c = berlinClock(ms);
  return `${c.date} ${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')} Berlin`;
}

/** Issue body: aggregate tables only. `live` = metrics of this run, `day` = the Berlin day they cover. */
export function renderIssueBody({ live, day, partial, history, nowMs }) {
  const row = (k, v) => `| ${k} | **${v}** |`;
  const dayLabel = partial ? `${day} (so far)` : day;
  const lines = [
    '## 📊 Pearl Loom player stats',
    '',
    `_Updated ${fmtBerlin(nowMs)} · aggregate counts from Cloudflare D1 · AI rivals excluded_`,
    '',
    `### ${dayLabel}`,
    '',
    '| Metric | Count |',
    '| :--- | ---: |',
    row('Active players today', live.activeToday),
    row('New players today', live.newToday),
    row('Returning players today', live.returningToday),
    row(`Registered players (≥ ${REGISTERED_MIN_LEVELS} levels)`, live.registered),
    row('Registered and active in the last 7 days', live.registeredActive7d),
    row('Active in the last 7 days', live.active7d),
    row('Active in the last 30 days', live.active30d),
    row('All players', live.totalPlayers),
    '',
    '### Last 30 days',
    '',
  ];
  const recent = history.slice(0, 30);
  if (recent.length === 0) {
    lines.push('_No nightly snapshot yet; the first one is taken at 23:55 Berlin._');
  } else {
    lines.push('| Day | Active | New | Returning | Registered |', '| :--- | ---: | ---: | ---: | ---: |');
    for (const e of recent) {
      lines.push(`| ${e.day}${e.late ? ' ⏱' : ''} | ${e.activeToday} | ${e.newToday} | ${e.returningToday} | ${e.registered} |`);
    }
    if (recent.some((e) => e.late)) lines.push('', '⏱ late snapshot (taken after midnight; may slightly over-count).');
  }
  lines.push(
    '',
    '### Health',
    '',
    '| Metric | Count |',
    '| :--- | ---: |',
    row('New crash fingerprints (7 days)', live.crashNew7d),
    row('Crash fingerprints seen (7 days)', live.crashSeen7d),
    row('Pending player feedback', live.feedbackPending),
    '',
    '### Economy',
    '',
    `Players with linked devices (sync code): **${live.linkedDevicePlayers}**`,
    '',
  );
  if (live.topCosmetics.length === 0) {
    lines.push('_No paid cosmetics owned yet._');
  } else {
    lines.push('| Most-owned paid cosmetics | Price | Owners |', '| :--- | ---: | ---: |');
    for (const c of live.topCosmetics) lines.push(`| ${c.name} | ${c.price}★ | ${c.owners} |`);
  }
  lines.push(
    '',
    '<details><summary>Definitions</summary>',
    '',
    '- **Active**: the app reached the leaderboard Worker that Berlin day (`device_tokens.last_seen_at`).',
    '- **New**: first registered with the Worker that day. **Returning** = active − new.',
    `- **Registered**: finished at least ${REGISTERED_MIN_LEVELS} boards (any mode) with a synced score.`,
    '- A day is captured at 23:55 Berlin (`last_seen_at` is overwritten on the next visit, so it cannot be recounted later).',
    '',
    '</details>',
    '',
    '<sub>Generated by `.github/workflows/player-stats.yml` (`scripts/player-stats.mjs`). Daily history and README badges live on the `stats` branch. This body is rewritten nightly; comments are kept.</sub>',
  );
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Files & GitHub
// ---------------------------------------------------------------------------
export function readHistory(outDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(outDir, 'history.json'), 'utf8'));
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.day === 'string') : [];
  } catch {
    return [];
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

async function github(repo, token, method, route, body) {
  const resp = await fetch(`https://api.github.com/repos/${repo}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'pearl-loom-player-stats',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await resp.json().catch(() => null);
  return { ok: resp.ok, status: resp.status, data };
}

/** Finds the stats Issue by label (creating the label and Issue on first run) and rewrites its body. */
async function upsertStatsIssue(repo, token, body) {
  const label = await github(repo, token, 'POST', '/labels', {
    name: ISSUE_LABEL,
    color: 'f5a623',
    description: 'Nightly aggregate player stats (scripts/player-stats.mjs)',
  });
  if (!label.ok && label.status !== 422) throw new Error(`GitHub label create failed (${label.status})`);

  const found = await github(repo, token, 'GET', `/issues?labels=${ISSUE_LABEL}&state=all&per_page=5`);
  if (!found.ok) throw new Error(`GitHub issue lookup failed (${found.status})`);
  const existing = (found.data ?? []).find((i) => !i.pull_request);
  if (existing) {
    const upd = await github(repo, token, 'PATCH', `/issues/${existing.number}`, { body });
    if (!upd.ok) throw new Error(`GitHub issue update failed (${upd.status}) on #${existing.number}`);
    return { number: existing.number, url: existing.html_url, created: false };
  }
  const created = await github(repo, token, 'POST', '/issues', { title: ISSUE_TITLE, body, labels: [ISSUE_LABEL] });
  if (!created.ok || !created.data?.number) throw new Error(`GitHub issue create failed (${created.status})`);
  return { number: created.data.number, url: created.data.html_url, created: true };
}

function parseArgs(argv) {
  const args = { outDir: '', dryRun: false, manual: false, nowMs: Date.now() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.outDir = path.resolve(argv[++i] ?? '');
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--manual') args.manual = true;
    else if (a === '--now') args.nowMs = Date.parse(argv[++i] ?? '');
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (!Number.isFinite(args.nowMs)) throw new Error('--now needs an ISO date/time.');
  return args;
}

function loadEnv() {
  const merged = {};
  for (const rel of ['.env', '.env.local']) {
    const full = path.join(ROOT, rel);
    if (fs.existsSync(full)) Object.assign(merged, parseEnvFile(fs.readFileSync(full, 'utf8')));
  }
  return { ...merged, ...process.env };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = loadEnv();
  const manual = args.manual || args.dryRun || env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  if (!args.dryRun && !args.outDir) throw new Error('--out <stats branch worktree> is required (or use --dry-run).');

  const history = args.outDir ? readHistory(args.outDir) : [];
  const decision = decideSnapshot({ nowMs: args.nowMs, manual, history });
  if (decision.action === 'skip') {
    console.log(`[player-stats] skip: ${decision.reason}`);
    return;
  }

  const accountId = String(env.CLOUDFLARE_ACCOUNT_ID ?? '').trim();
  const cfToken = String(env.CLOUDFLARE_API_TOKEN || env.CLOUDFLARE_READ_TOKEN || env.CLOUDFLARE_READONLY_API_TOKEN || '').trim();
  const databaseId = String(env.CLOUDFLARE_D1_DATABASE_ID || discoverDatabaseId()).trim();
  if (!accountId || !cfToken || !databaseId) {
    throw new Error('Set CLOUDFLARE_ACCOUNT_ID, a Cloudflare D1 token and the D1 database id.');
  }

  const dayStartMs = berlinDayStartMs(decision.day);
  const live = await collectMetrics((sql, params) => queryD1(accountId, databaseId, cfToken, sql, params), {
    dayStartMs,
    nowMs: args.nowMs,
  });

  const nextHistory =
    decision.action === 'record'
      ? mergeHistory(history, toHistoryEntry(decision.day, live, { late: decision.late, nowMs: args.nowMs }))
      : history;
  const latest = nextHistory[0];
  const badges = {
    'active-today.json': buildBadge('daily players', latest ? latest.activeToday : live.activeToday),
    'players.json': buildBadge('registered players', live.registered),
  };
  const body = renderIssueBody({ live, day: decision.day, partial: decision.action === 'live', history: nextHistory, nowMs: args.nowMs });

  console.log(
    `[player-stats] ${decision.action} ${decision.day}${decision.late ? ' (late)' : ''}: active ${live.activeToday}, new ${live.newToday}, registered ${live.registered}, 7d ${live.active7d}, 30d ${live.active30d}, all ${live.totalPlayers}`,
  );
  if (args.dryRun) {
    console.log(`\n${body}\n`);
    return;
  }

  writeJson(path.join(args.outDir, 'history.json'), nextHistory);
  for (const [file, badge] of Object.entries(badges)) writeJson(path.join(args.outDir, 'badges', file), badge);

  const repo = String(env.GITHUB_REPOSITORY ?? '').trim();
  const ghToken = String(env.GITHUB_TOKEN ?? '').trim();
  if (!repo || !ghToken) throw new Error('Set GITHUB_REPOSITORY and GITHUB_TOKEN to update the stats Issue.');
  const issue = await upsertStatsIssue(repo, ghToken, body);
  console.log(`[player-stats] ${issue.created ? 'created' : 'updated'} Issue #${issue.number} (${issue.url})`);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((err) => {
    console.error(`[player-stats] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
