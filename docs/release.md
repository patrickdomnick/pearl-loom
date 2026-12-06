# Release, Deploy & Dependency Rules

Read this only when releasing, deploying, touching CI, or changing levels. Day-to-day rules live in `AGENTS.md`.

## Releasing
- Bump `package.json` `"version"` to `X.Y.Z` **and** `CACHE_NAME` in `public/sw.js` (`pearl-loom-vN`, +1) in the same change, so installed PWAs flush stale WASM/bundles.
- `pnpm check:contracts` Check #8 fails if `package.json` lags behind a `v*.*.*` git tag or mismatches a tagged `HEAD`.
- Pushing a `v*.*.*` tag runs `.github/workflows/release.yml`, which verifies tag ↔ `package.json` parity and publishes the GitHub Release. Local sessions tag `vX.Y.Z` (annotated, "Pearl Loom vX.Y.Z") on the verified release commit when they push `main`; cloud sandboxes can't push tags, so Patrick tags those.

## Deploys (automatic on push to `main`)
- `.github/workflows/deploy-pages.yml` publishes the PWA to GitHub Pages at **https://pearl-loom.neuenfeldt.dev** (custom domain via `public/CNAME`).
- `.github/workflows/deploy-worker.yml` runs when `workers/leaderboard/**` or `public/levels.json` changes: Worker SQLite tests → numbered D1 migrations → seeds `seed-bounds.sql` / `seed-ai-players.sql` only when those files change (or when forced via `workflow_dispatch`, to protect the D1 free-tier 100k writes/day) → deploy → `/api/health` smoke test.
- When curated levels change, run `pnpm lb:export-sql` so `seed-bounds.sql` matches `public/levels.json` (Check #7).

## Dependencies
- `.github/dependabot.yml`: weekly grouped PRs (7-day cooldown) for root pnpm, Worker pnpm and GitHub Actions.
- `.github/workflows/ci.yml` verifies every PR with zero secrets; its job name is a required status check on `main`, so don't rename it.
- `.github/workflows/dependabot-auto-merge.yml` squash-merges verified minor/patch/security PRs (`workflow_run` + `--match-head-commit`) and holds majors for review.

## Portability invariant
- Keep `vite.config.ts` at `base: './'` and every runtime asset/PWA URL relative (`./game.wasm`, `./manifest.webmanifest`, `./sw.js`, `./apple-touch-icon.png`), so the same build works on `localhost:4173`, the custom domain and `/pearl-loom/` on Pages. `check:contracts` guards this.

## Hygiene
- Never commit `node_modules/`, `dist/`, `test-results/` or the generated `public/game.wasm`.

## Player stats
- `.github/workflows/player-stats.yml` runs `scripts/player-stats.mjs` at 23:55 Europe/Berlin (two UTC crons; the script skips the off-season one and fills a missed day if a run is late). Manual `workflow_dispatch` refreshes the badges and the Issue with "today so far" without touching history.
- Read-only D1 queries (`assertReadOnlySql`), aggregate counts only (the repo is public), AI rivals (`ai-player-*`) excluded. **Active** = `device_tokens.last_seen_at` in the Berlin day (overwritten on each visit, hence the 23:55 snapshot); **registered** = 5 or more synced boards.
- Output: `badges/*.json` (shields.io endpoint badges in the README) and `history.json` (90 days) on the orphan `stats` branch, which triggers no deploy; the body of the Issue labelled `player-stats` is rewritten nightly (pin it once by hand). Local dry run: `node scripts/player-stats.mjs --dry-run`.
