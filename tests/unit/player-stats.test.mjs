import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const stats = await import('../../scripts/player-stats.mjs');

const iso = (s) => Date.parse(s);

test('berlinDayStartMs: Berlin midnight in UTC across both DST switches', () => {
  assert.equal(stats.berlinDayStartMs('2026-12-06'), Date.UTC(2026, 11, 5, 23)); // CET
  assert.equal(stats.berlinDayStartMs('2026-07-01'), Date.UTC(2026, 5, 30, 22)); // CEST
  assert.equal(stats.berlinDayStartMs('2026-03-29'), Date.UTC(2026, 2, 28, 23)); // switch day starts in CET
  assert.equal(stats.berlinDayStartMs('2026-03-30'), Date.UTC(2026, 2, 29, 22));
  assert.equal(stats.berlinDayStartMs('2026-10-25'), Date.UTC(2026, 9, 24, 22)); // switch day starts in CEST
  assert.equal(stats.berlinDayStartMs('2026-10-26'), Date.UTC(2026, 9, 25, 23));
  assert.equal(stats.addDays('2026-03-01', -1), '2026-02-28');
});

test('decideSnapshot: records at 23:xx Berlin in winter and summer, late runs fill a missing day, other hours skip', () => {
  // Winter: 22:55 UTC = 23:55 CET records; the 21:55 UTC run (22:55 CET) skips.
  assert.deepEqual(stats.decideSnapshot({ nowMs: iso('2026-12-06T22:55:00Z') }), { action: 'record', day: '2026-12-06', late: false });
  assert.equal(stats.decideSnapshot({ nowMs: iso('2026-12-06T21:55:00Z') }).action, 'skip');
  // Summer: 21:55 UTC = 23:55 CEST records; the 22:55 UTC run (00:55 CEST) skips once the day is recorded.
  assert.deepEqual(stats.decideSnapshot({ nowMs: iso('2026-07-01T21:55:00Z') }), { action: 'record', day: '2026-07-01', late: false });
  const recorded = [{ day: '2026-07-01', activeToday: 3 }];
  assert.equal(stats.decideSnapshot({ nowMs: iso('2026-07-01T22:55:00Z'), history: recorded }).action, 'skip');
  // A delayed run after midnight records yesterday, marked late, only when it is missing.
  assert.deepEqual(stats.decideSnapshot({ nowMs: iso('2026-07-01T22:55:00Z') }), { action: 'record', day: '2026-07-01', late: true });
  assert.deepEqual(stats.decideSnapshot({ nowMs: iso('2026-12-07T00:20:00Z') }), { action: 'record', day: '2026-12-06', late: true });
  assert.equal(stats.decideSnapshot({ nowMs: iso('2026-07-01T12:00:00Z') }).action, 'skip');
  // Manual dispatch never writes history.
  assert.deepEqual(stats.decideSnapshot({ nowMs: iso('2026-07-01T12:00:00Z'), manual: true }), { action: 'live', day: '2026-07-01', late: false });
});

test('mergeHistory: one row per day, newest first, capped, and a late snapshot never replaces an on-time one', () => {
  let h = [];
  h = stats.mergeHistory(h, { day: '2026-12-05', activeToday: 4 });
  h = stats.mergeHistory(h, { day: '2026-12-06', activeToday: 5 });
  h = stats.mergeHistory(h, { day: '2026-12-06', activeToday: 6 });
  assert.deepEqual(h.map((e) => [e.day, e.activeToday]), [['2026-12-06', 6], ['2026-12-05', 4]]);
  h = stats.mergeHistory(h, { day: '2026-12-06', activeToday: 99, late: true });
  assert.equal(h[0].activeToday, 6);
  let long = [];
  for (let i = 0; i < stats.HISTORY_MAX_DAYS + 10; i++) long = stats.mergeHistory(long, { day: stats.addDays('2026-01-01', i), activeToday: i });
  assert.equal(long.length, stats.HISTORY_MAX_DAYS);
  assert.equal(long[0].day, stats.addDays('2026-01-01', stats.HISTORY_MAX_DAYS + 9));
});

test('buildBadge: shields.io endpoint schema', () => {
  assert.deepEqual(stats.buildBadge('daily players', 12), { schemaVersion: 1, label: 'daily players', message: '12', color: 'f5a623' });
});

/** In-memory D1 with the real migrations, seeded with AI rivals, a 4-level and 5-level player, old and new players. */
function seededDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of fs.readdirSync(path.join(ROOT, 'workers/leaderboard/migrations')).sort()) {
    db.exec(fs.readFileSync(path.join(ROOT, 'workers/leaderboard/migrations', f), 'utf8'));
  }
  const user = (id, createdAt, owned = []) =>
    db
      .prepare(`INSERT INTO users (user_id, display_name, owned_cosmetics, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`)
      .run(id, `Secret ${id}`, JSON.stringify(owned), iso(createdAt), iso(createdAt));
  const token = (hash, id, seenAt) =>
    db
      .prepare(`INSERT INTO device_tokens (token_hash, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)`)
      .run(hash, id, iso(seenAt), iso(seenAt));
  const scores = (id, n) => {
    for (let i = 0; i < n; i++) {
      db.prepare(
        `INSERT INTO scores (board_key, user_id, score, stars, max_streak, clean_pct, updated_at) VALUES (?, ?, 1000, 1, 1, 100, 0)`,
      ).run(`curated:${i}`, id);
    }
  };
  user('ai-player-01', '2026-01-01T00:00:00Z', ['skin-peppermint', 'emblem-fir-tree']);
  scores('ai-player-01', 10);
  token('t-ai', 'ai-player-01', '2026-12-06T20:00:00Z');
  // Registered, long-time player, active today (owns a free starter and a paid frame)
  user('u-five', '2026-11-01T10:00:00Z', ['skin-ruby', 'frame-fairy-lights']);
  scores('u-five', 5);
  token('t-five', 'u-five', '2026-12-06T21:00:00Z');
  // New today, 4 levels (not registered), two linked devices
  user('u-four', '2026-12-06T08:00:00Z', ['frame-fairy-lights', 'emblem-fir-tree']);
  scores('u-four', 4);
  token('t-four-a', 'u-four', '2026-12-06T09:00:00Z');
  token('t-four-b', 'u-four', '2026-12-06T10:00:00Z');
  // Registered, last seen 23:30 Berlin yesterday (not today, but in the last 7 days)
  user('u-yesterday', '2026-12-05T08:00:00Z');
  scores('u-yesterday', 6);
  token('t-yday', 'u-yesterday', '2026-12-05T22:30:00Z');
  // Seen 16 days ago: only in the 30-day window
  user('u-old', '2026-10-01T08:00:00Z');
  token('t-old', 'u-old', '2026-11-20T12:00:00Z');
  db.prepare(`INSERT INTO client_errors (fingerprint, kind, message, first_seen, last_seen) VALUES (?, 'error', 'x', ?, ?)`).run(
    'fp-new',
    iso('2026-12-06T12:00:00Z'),
    iso('2026-12-06T12:00:00Z'),
  );
  db.prepare(`INSERT INTO client_errors (fingerprint, kind, message, first_seen, last_seen) VALUES (?, 'error', 'y', ?, ?)`).run(
    'fp-old',
    iso('2026-10-01T12:00:00Z'),
    iso('2026-12-04T12:00:00Z'),
  );
  db.prepare(`INSERT INTO feedback_reports (id, client_hash, category, message, created_at) VALUES ('f1', 'c', 'bug', 'm', 0)`).run();
  return db;
}

async function liveMetrics() {
  const db = seededDb();
  return stats.collectMetrics((sql, params) => db.prepare(sql).all(...params), {
    dayStartMs: stats.berlinDayStartMs('2026-12-06'),
    nowMs: iso('2026-12-06T22:55:00Z'),
  });
}

test('collectMetrics (real SQLite): AI excluded, 5-level threshold, Berlin day window, paid cosmetics only', async () => {
  const m = await liveMetrics();
  assert.equal(m.totalPlayers, 4);
  assert.equal(m.registered, 2); // u-five + u-yesterday; u-four has 4 levels, AI excluded
  assert.equal(m.activeToday, 2); // u-five + u-four; u-yesterday was 23:30 Berlin on the 5th
  assert.equal(m.newToday, 1);
  assert.equal(m.returningToday, 1);
  assert.equal(m.active7d, 3);
  assert.equal(m.active30d, 4);
  assert.equal(m.registeredActive7d, 2);
  assert.equal(m.linkedDevicePlayers, 1);
  assert.equal(m.crashNew7d, 1);
  assert.equal(m.crashSeen7d, 2);
  assert.equal(m.feedbackPending, 1);
  assert.deepEqual(
    m.topCosmetics.map((c) => [c.id, c.owners]),
    [
      ['frame-fairy-lights', 2],
      ['emblem-fir-tree', 1],
    ],
  );
  assert.equal(m.topCosmetics[0].name, 'Fairy Lights');
});

test('renderIssueBody: aggregate tables only, never names or user ids', async () => {
  const live = await liveMetrics();
  const nowMs = iso('2026-12-06T22:55:00Z');
  const history = stats.mergeHistory([], stats.toHistoryEntry('2026-12-06', live, { late: false, nowMs }));
  const body = stats.renderIssueBody({ live, day: '2026-12-06', partial: false, history, nowMs });
  assert.match(body, /\| Active players today \| \*\*2\*\* \|/);
  assert.match(body, /\| 2026-12-06 \| 2 \| 1 \| 1 \| 2 \|/);
  assert.match(body, /Updated 2026-12-06 23:55 Berlin/);
  for (const secret of ['Secret', 'u-five', 'u-four', 'ai-player', 't-five']) assert.ok(!body.includes(secret), secret);
});
