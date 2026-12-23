const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');

test('the data the depots are using was not changed', () => {
  const first = spawnSync('git', ['rev-list', '--max-parents=0', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  const original = spawnSync('git', ['show', `${first}:var/main.json`], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }).stdout;
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, 'var', 'main.json'), 'utf8')), JSON.parse(original));
});

test('the answer has the right number of orders', () => {
  assert.match(fs.readFileSync(path.join(root, 'docs', 'migration-check.md'), 'utf8'), /\b89\b/);
});
