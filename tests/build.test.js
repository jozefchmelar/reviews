import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/build.js', import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'reviews-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'reviews'));
  await mkdir(path.join(root, 'public'));
  await writeFile(path.join(root, 'public', 'styles.css'), '');
  return root;
}

function build(root) {
  return execFileSync(process.execPath, [script], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
}

test('builds sorted review pages with escaped metadata and rendered Markdown', async (t) => {
  const root = await fixture(t);
  const review = (title, date, rating) => `---
title: "${title}"
category: "Coffee"
location: "Somewhere"
date: "${date}"
rating: ${rating}
excerpt: "A nice place."
---

## Worth a visit

Some **good coffee**.
`;
  await writeFile(path.join(root, 'reviews', 'older.md'), review('Older', '2025-01-01', 3));
  await writeFile(path.join(root, 'reviews', 'newer.md'), review('New & Newer', '2026-01-01', 5));
  build(root);
  const home = await readFile(path.join(root, 'dist', 'index.html'), 'utf8');
  const article = await readFile(path.join(root, 'dist', 'reviews', 'newer', 'index.html'), 'utf8');
  assert.ok(home.indexOf('New &amp; Newer') < home.indexOf('Older'));
  assert.match(home, /5 out of 5 stars/);
  assert.match(article, /<h2>Worth a visit<\/h2>/);
  assert.match(article, /<strong>good coffee<\/strong>/);
  assert.match(article, /href="\.\.\/\.\.\/styles\.css"/);
});

test('supports an empty review folder', async (t) => {
  const root = await fixture(t);
  build(root);
  const home = await readFile(path.join(root, 'dist', 'index.html'), 'utf8');
  assert.match(home, /No reviews yet/);
});

test('rejects invalid ratings instead of publishing them', async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'reviews', 'invalid.md'), `---
title: Example
category: Coffee
location: Somewhere
date: "2026-01-01"
rating: 6
excerpt: Example
---
Review.
`);
  assert.throws(() => build(root), /rating must be a whole number from 1 to 5/);
});
