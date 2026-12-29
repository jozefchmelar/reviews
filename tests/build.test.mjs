import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

async function fixture(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'jekyll-reviews-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (const name of ['_config.yml', 'index.html', '_layouts', '_includes', 'public']) {
    await cp(path.join(root, name), path.join(directory, name), { recursive: true });
  }
  await mkdir(path.join(directory, 'reviews'));
  return directory;
}

function build(directory) {
  execFileSync('bundle', ['exec', 'jekyll', 'build', '--safe'], {
    cwd: directory,
    env: { ...process.env, BUNDLE_GEMFILE: path.join(root, 'Gemfile') },
    stdio: 'pipe',
  });
}

test('Jekyll builds dated reviews with escaped metadata and project-site links', async (t) => {
  const directory = await fixture(t);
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
  await writeFile(path.join(directory, 'reviews', 'older.md'), review('Older', '2025-01-01', 3));
  await writeFile(path.join(directory, 'reviews', 'newer.md'), review('New & Newer', '2026-01-01', 5));
  build(directory);
  const home = await readFile(path.join(directory, '_site', 'index.html'), 'utf8');
  const article = await readFile(path.join(directory, '_site', 'reviews', 'newer', 'index.html'), 'utf8');
  assert.ok(home.indexOf('New &amp; Newer') < home.indexOf('Older'));
  assert.match(home, /href="\/reviews\/reviews\/newer\/"/);
  assert.match(home, /5 out of 5 stars/);
  assert.match(article, /<h2[^>]*>Worth a visit<\/h2>/);
  assert.match(article, /<strong>good coffee<\/strong>/);
  assert.match(article, /href="\/reviews\/public\/styles\.css"/);
});

test('Jekyll supports an empty review folder', async (t) => {
  const directory = await fixture(t);
  build(directory);
  const home = await readFile(path.join(directory, '_site', 'index.html'), 'utf8');
  assert.match(home, /No reviews yet/);
});
