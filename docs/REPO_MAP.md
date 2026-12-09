# Repo Map (read this before exploring)

One line per area: what owns what, and which files are too big to read whole. For **big** files, `grep -n` for the symbol you need and read only that range.

## Game simulation — `sim/` (Go → TinyGo WASM)
- `engine.go` — Engine struct, constants (ABI offsets, `SceneFloats`, `StateFloats = 77`, phases, penalties), buffer layout.
- `gameplay.go` — tap/stitch/tray/cascade rules, scoring, Heart bonus, star thresholds.
- `render_sync.go` — packs scene + state buffers each frame (animations, springs).
- `solver.go` (**big**, 51 KB) — bitboard solver, Hint, 3★ verification, board flow scoring. `three_star_solve.go` — tray-budgeted 3★ proof.
- `artworks.go`, `artworks_shapes.go`, `mandala.go`, `events.go` — curated art, seeded boards (Daily/Random/Custom), Advent levels.
- `solar.go` — 24-hour sun direction/intensity for the real-time lighting drift.
- `ai_players.go` + `cmd/seed-ai-players` — AI leaderboard rows. `cmd/export-levels` — regenerates `public/levels.json`.
- Tests: `engine_test.go` (**big**), `ai_players_test.go`, `seed_bounds_parity_test.go`.

## Rendering — `src/renderer/`
- `raytrace.wgsl` (**big**, 73 KB) — the whole raytracer; `SceneData` struct must match `SceneFloats` (1,320).
- `webgpu.ts` — device lifecycle, upload, device-lost recovery.

## App shell — `src/`
- `main.ts` (**big**, ~100 KB, 2.4k lines) — boot, screen state, HUD, input, completion/tray modals, sync wiring. Every run starts through `startRun()`. Grep, don't read.
- `wasmBridge.ts` (**big**) — WASM loading + typed `SimSnapshot` reads. `testBridge.ts` — `window.__GAME_TEST__`.
- `catalog.ts` — built-in catalog data: `VISUAL_THEMES` (UI palettes), `CHAPTERS`, the 220-level `CURATED_LEVELS` fallback and `getDailyThemeForDateKey`. Mirrors `sim/artworks.go` / `sim/mandala.go`; `check:contracts` fails on drift. Keep it import-free (the guard loads it in Node).
- `camera.ts` — pinhole camera math for screen ↔ board taps (mirrors `sim/engine.go` `Cam*` constants). `preview.ts` — SVG embroidery thumbnails for archive cards. `playerName.ts` — random default player names.
- `gallery.ts` — local progress store (completions, dailies, star wallet, cosmetics ownership, migrations).
- `events.ts` — trusted Cloudflare clock, Advent door gating, edition keys.
- `leaderboard.ts` (types + mock provider), `leaderboardCloudflare.ts` (live client, outbox, sync).
- `cosmetics.ts` (catalog, must match Worker prices), `config.ts` (remote `config.json`), `levels.ts` (remote `levels.json`).
- `i18n.ts` (**big**, EN + DE strings; keep keys in parity), `pwa.ts` (SW + update banner), `errorReporter.ts`.
- `ui/` — `sheets.ts` (**big**, all bottom sheets + Start Menu copy), `cards.ts`, `coach.ts` (tutorial + special tips), `fx.ts` (callouts, shake), `boutiqueSheet.ts`, `avatar.ts`, `leaderboardSheet.ts`.
- `audio/soundscape.ts` — procedural audio + haptics.
- `index.html` (**big**, all overlays/sheets markup), `style.css` (**big**, 113 KB).

## Backend — `workers/leaderboard/`
- `src/index.ts` (**big**, 65 KB) — every API route, bounds checks, sync, cosmetics merge, telemetry.
- `migrations/000N_*.sql` — D1 schema. **Generated, never read whole:** `seed-bounds.sql`, `seed-ai-players.sql`, `seed-mock.sql` (376 KB).

## Data & build
- **Generated, never read whole:** `public/levels.json` (214 KB, one line; regenerate via `sim/cmd/export-levels`, then `pnpm lb:export-sql`), `public/game.wasm`.
- `public/config.json` — live tuning (jiggle, scoring penalties, leaderboard URL). `public/sw.js` — `CACHE_NAME` (`pearl-loom-vX.Y.Z`, bumped automatically by Release Please).
- `release-please-config.json`, `.release-please-manifest.json`, `CHANGELOG.md` — Release Please configuration, version manifest, and generated changelog.
- `scripts/check-contracts.mjs` — fast guards (ABI parity, WGSL keywords, spoilers, catalog/price parity, `src/catalog.ts` ↔ Go campaign/theme/Daily-hash parity, Worker board-key range, cross-file release version/tag parity). `check-conventional-commit.mjs` (PR title guard), `export-leaderboard-sql.mjs` (`pnpm lb:export-sql`), `inspect-leaderboard.mjs` (`pnpm lb:inspect`), `sync-feedback-to-github.mjs` (feedback/crash → Issues), `player-stats.mjs` (nightly player stats → README badges + stats Issue), `classify-dependabot-pr.mjs`, `setup-env.sh`, `build-wasm.sh`.
- `.github/workflows/` — `ci.yml` (PR gate + Conventional Commit title check), `deploy-pages.yml`, `deploy-worker.yml`, `release.yml` (Release Please PR + tag/GitHub Release), `codeql.yml`, `monitor-worker.yml` (health check), `dependabot-auto-merge.yml`, `sync-feedback-issues.yml`, `player-stats.yml` (23:55 Berlin, writes the `stats` branch).

## Tests
- `tests/unit/store-and-preview.test.mjs` (client store, providers, events), `worker-api.test.mjs` (Worker against real SQLite), `telemetry.test.mjs` (client error reporter), `player-stats.test.mjs` (stats snapshot + queries on real SQLite), `release-automation.test.mjs` (Conventional Commit parser + Release Please parity). Run one with `node --test --test-name-pattern "<name>" tests/unit/<file>`.
- `tests/e2e/playtest.spec.ts` (**big**, 3 long Playwright playtests; ~3–4 min).

## Docs
- `docs/specs/01-game-vision.md` — current game truth (short). History/rationale: `docs/specs/history/01-game-vision-deltas.md` (**big**, search only).
- `docs/specs/00`, `02`, `03-design-philosophy-and-polish.md` — platform, verification contract, feel principles. `docs/specs/spikes/` — experiment notes. The superseded 200-level plan lives in `history/03-campaign-200-plan.md`.
- `docs/release.md` — release, deploy, Dependabot and portability rules. `docs/cloudflare-leaderboard-setup.md` — Worker/D1 setup.
