#!/usr/bin/env node
/**
 * Validates that a PR title (or commit subject) follows the Conventional Commits format
 * required by Release Please to compute semver bumps and categorized release notes.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ALLOWED_TYPES = [
  'feat',
  'fix',
  'perf',
  'revert',
  'docs',
  'style',
  'refactor',
  'test',
  'build',
  'ci',
  'chore',
];

const CONVENTIONAL_RE =
  /^(feat|fix|perf|revert|docs|style|refactor|test|build|ci|chore)(?:\(([a-z0-9][a-z0-9._/-]*)\))?(!)?:\s+(\S.*)$/;

/**
 * Parses a single-line Conventional Commit subject.
 * Returns structured metadata or `null` when the subject is invalid.
 */
export function parseConventionalCommit(subject) {
  if (typeof subject !== 'string') return null;
  if (/[\r\n]/.test(subject)) return null;
  const trimmed = subject.trim();
  if (!trimmed) return null;

  const match = CONVENTIONAL_RE.exec(trimmed);
  if (!match) return null;

  const [, type, scope, bang, description] = match;
  return {
    type,
    scope: scope ?? null,
    breaking: Boolean(bang),
    description: description.trim(),
  };
}

/** Returns true when `subject` is a valid Conventional Commit header. */
export function isValidConventionalCommit(subject) {
  return parseConventionalCommit(subject) !== null;
}

const isCliEntry =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCliEntry) {
  const subject = process.argv[2] ?? '';
  const parsed = parseConventionalCommit(subject);
  if (parsed) {
    console.log(`✓ Conventional Commit valid: ${subject.trim()}`);
    process.exit(0);
  }

  console.error(`✗ Invalid Conventional Commit title: ${JSON.stringify(subject)}`);
  console.error(`Allowed types: ${ALLOWED_TYPES.join(', ')}`);
  console.error('Valid examples:');
  console.error('  feat(daily): add streak saver reward');
  console.error('  fix(hud): prevent score pill flicker');
  console.error('  perf(shader): skip empty board cells');
  console.error('  feat!: reset seasonal leaderboard schema');
  console.error('  chore(deps): bump vite from 8.3.8 to 8.3.9');
  process.exit(1);
}
