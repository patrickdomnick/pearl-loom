# Release, Deploy & Dependency Rules

Read this only when releasing, deploying, touching CI, or changing levels. Day-to-day rules live in `AGENTS.md`.

## Releasing (Automated via Release Please)
- Releases are automated by **Release Please** (`.github/workflows/release.yml` + `release-please-config.json` + `.release-please-manifest.json`), driven by [Conventional Commits](https://www.conventionalcommits.org/) on `main`:
  - `feat:` → minor bump (`X.Y.0`) under **Features**
  - `fix:`, `perf:`, `revert:` → patch bump (`X.Y.Z`) under **Bug Fixes** / **Performance Improvements** / **Reverts**
  - `feat!:` / `fix!:` or a `BREAKING CHANGE:` footer → major bump (`X.0.0`)
  - `chore:`, `docs:`, `test:`, `ci:`, `refactor:`, `style:`, `build:` → hidden from release notes and do not trigger a release on their own
  - To force an explicit version, add a `Release-As: X.Y.Z` commit footer.
- **Files updated automatically by the Release PR** (do not bump these manually):
  - `package.json` (`"version"`, which Vite injects into `__APP_VERSION__` and `dist/version.json` at build time)
  - `workers/leaderboard/package.json` (`"version"`)
  - `public/sw.js` (`CACHE_NAME = 'pearl-loom-vX.Y.Z'; // x-release-please-version`, flushing stale iOS PWA caches)
  - `.release-please-manifest.json`
  - `CHANGELOG.md` (categorized release notes from Conventional Commits)
- **Flow**:
  1. Merge PRs or push Conventional Commits to `main`. `.github/workflows/ci.yml` runs `scripts/check-conventional-commit.mjs` on every PR title so squash-merges always produce valid commit headers.
  2. `.github/workflows/release.yml` opens or updates a single Release PR (`chore(main): release X.Y.Z`) with the version bumps and generated changelog.
  3. Merging the Release PR triggers `release.yml` again to tag `vX.Y.Z`, publish the GitHub Release with generated notes, and trigger `deploy-pages.yml` to deploy the freshly versioned PWA.
  4. **GitHub Actions token**: works out of the box with `GITHUB_TOKEN` (requires `can_approve_pull_request_reviews: true` in workflow permissions and merging the Release PR with admin bypass, since `GITHUB_TOKEN` PRs do not trigger `ci.yml`). To have `ci.yml` run automatically on Release PRs as well, add an optional `RELEASE_PLEASE_TOKEN` repository secret (fine-grained PAT with `contents: write` and `pull-requests: write`).
- `pnpm check:contracts` Check #8 verifies cross-file parity across `package.json`, `public/sw.js`, `workers/leaderboard/package.json`, `.release-please-manifest.json`, `release-please-config.json`, and `v*.*.*` git tags.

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
