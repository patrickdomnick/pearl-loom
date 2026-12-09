import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ALLOWED_TYPES,
  isValidConventionalCommit,
  parseConventionalCommit,
} from '../../scripts/check-conventional-commit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('parseConventionalCommit accepts all allowed types, scopes, and breaking markers', () => {
  for (const type of ALLOWED_TYPES) {
    const plain = parseConventionalCommit(`${type}: valid description`);
    assert.deepEqual(plain, {
      type,
      scope: null,
      breaking: false,
      description: 'valid description',
    });

    const scoped = parseConventionalCommit(`${type}(scope/sub_1.2-a): scoped change`);
    assert.deepEqual(scoped, {
      type,
      scope: 'scope/sub_1.2-a',
      breaking: false,
      description: 'scoped change',
    });
  }

  assert.deepEqual(parseConventionalCommit('feat!: breaking change'), {
    type: 'feat',
    scope: null,
    breaking: true,
    description: 'breaking change',
  });

  assert.deepEqual(parseConventionalCommit('fix(api/auth)!: require new header'), {
    type: 'fix',
    scope: 'api/auth',
    breaking: true,
    description: 'require new header',
  });

  // Dependabot & Release Please PR titles
  assert.equal(isValidConventionalCommit('chore(deps): bump vite from 8.3.8 to 8.3.9'), true);
  assert.equal(isValidConventionalCommit('chore(worker-deps): bump wrangler from 4.0.0 to 4.1.0'), true);
  assert.equal(isValidConventionalCommit('chore(ci): bump actions/checkout from 6 to 7'), true);
  assert.equal(isValidConventionalCommit('chore(main): release 4.6.0'), true);
});

test('isValidConventionalCommit rejects non-conventional and malformed PR titles', () => {
  const invalidTitles = [
    '',
    '   ',
    'Update README',
    'WIP',
    'Feat: uppercase type',
    'feat:',
    'feat:   ',
    'feat(): empty scope',
    'feat(BadScope): uppercase scope',
    'unknown: unsupported type',
    'feat:no space after colon',
    'feat: first line\nsecond line',
    null,
    undefined,
  ];

  for (const title of invalidTitles) {
    assert.equal(isValidConventionalCommit(title), false, `Expected invalid title to fail: ${JSON.stringify(title)}`);
  }
});

test('Release Please config, manifest, package versions, sw.js, and CHANGELOG stay aligned', () => {
  const pkg = JSON.parse(readRepoFile('package.json'));
  const workerPkg = JSON.parse(readRepoFile('workers/leaderboard/package.json'));
  const manifest = JSON.parse(readRepoFile('.release-please-manifest.json'));
  const config = JSON.parse(readRepoFile('release-please-config.json'));
  const swJs = readRepoFile('public/sw.js');
  const changelog = readRepoFile('CHANGELOG.md');

  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  assert.equal(workerPkg.version, pkg.version);
  assert.equal(manifest['.'], pkg.version);

  assert.equal(config['release-type'], 'node');
  assert.equal(config['include-component-in-tag'], false);
  assert.equal(config['include-v-in-tag'], true);
  assert.equal(config['include-v-in-release-name'], true);

  const rootPkgConfig = config.packages?.['.'];
  assert.ok(rootPkgConfig, 'release-please-config.json must define packages["."]');
  assert.equal(rootPkgConfig['changelog-path'], 'CHANGELOG.md');
  assert.deepEqual(rootPkgConfig['extra-files'], [
    { type: 'generic', path: 'public/sw.js' },
    { type: 'json', path: 'workers/leaderboard/package.json', jsonpath: '$.version' },
  ]);

  // Simulate Release Please Generic updater on the annotated line of public/sw.js
  const lines = swJs.split(/\r?\n/);
  const cacheLine = lines.find((line) => line.includes('x-release-please-version'));
  assert.ok(cacheLine, 'public/sw.js must have an x-release-please-version line');
  assert.match(cacheLine, new RegExp(`pearl-loom-v${pkg.version.replaceAll('.', '\\.')}`));

  const rpGenericVersionRe =
    /(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)(-(?<preRelease>[\w.]+))?(\+(?<build>[-\w.]+))?/;
  const simulatedNextSwLine = cacheLine.replace(rpGenericVersionRe, '9.8.7');
  assert.equal(simulatedNextSwLine, "const CACHE_NAME = 'pearl-loom-v9.8.7'; // x-release-please-version");

  // Simulate Release Please Changelog updater anchor detection
  const rpChangelogHeaderRe = /\n###? v?[0-9[]/s;
  assert.ok(
    rpChangelogHeaderRe.test(changelog.replace(/\r\n/g, '\n')),
    'CHANGELOG.md must contain a version header anchor for Release Please',
  );
});
