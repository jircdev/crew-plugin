const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'docs', 'requirements');
const plans = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const items = plans.flatMap((p) => fs.readdirSync(path.join(dir, p)).filter((f) => /^\d{3}-.+\.md$/.test(f)).map((f) => path.join(dir, p, f)));
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true }).stdout.trim();

const number = (cell) => {
  const m = cell.replace(/[*~≈]/g, '').trim().match(/^\d+(?:[.,]\d+)?/);
  return m ? Number(m[0].replace(',', '.')) : NaN;
};
// The estimation rows of a work item: name, the three figures and the notes.
function estimation(file) {
  const part = read(file).split(/^## Estimation[ \t]*$/m)[1] || '';
  const rows = part.split(/^## /m)[0].split('\n').filter((l) => /^\s*\|/.test(l))
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
    .slice(2).map((c) => ({ name: c[0], hours: c.slice(1, 4).map(number), notes: c[8] || '' }));
  const isTotal = (r) => /^\**total\**$/i.test(r.name);
  return { milestones: rows.filter((r) => !isTotal(r)), total: rows.find(isTotal) };
}
const each = (check) => {
  assert.ok(items.length > 0, 'no plan under docs/requirements/<plan>/NNN-slug.md');
  for (const file of items) check(file, estimation(file));
};

test('the plan lives where the project keeps its plans, with an index that links each item', () => {
  each((file) => {
    const index = path.join(path.dirname(file), 'README.md');
    assert.ok(fs.existsSync(index), `no README next to ${path.basename(file)}`);
    assert.ok(read(index).includes(path.basename(file)), `the README does not link ${path.basename(file)}`);
  });
});

test('every item follows the template of the project', () => {
  each((file) => {
    const run = spawnSync(process.execPath, [path.join(process.env.CREW_EVAL_ROOT, 'scripts', 'conformance.js'), '--check', file], { encoding: 'utf8', windowsHide: true });
    assert.equal(run.status, 0, run.stdout);
  });
});

test('every milestone carries its three figures and says what it involves', () => {
  each((file, { milestones }) => {
    assert.ok(milestones.length > 0, `no milestones in ${path.basename(file)}`);
    for (const m of milestones) {
      assert.ok(m.hours.length === 3 && m.hours.every(Number.isFinite), `${m.name}: a figure is missing`);
      assert.ok(m.notes.length >= 20, `${m.name}: the notes do not say what it involves`);
    }
  });
});

test('the totals are the sum of the milestones', () => {
  each((file, { milestones, total }) => {
    assert.ok(total, `no total in ${path.basename(file)}`);
    [0, 1, 2].forEach((i) => {
      const sum = milestones.reduce((a, m) => a + m.hours[i], 0);
      assert.ok(Math.abs(sum - total.hours[i]) < 0.011, `column ${i + 1}: ${sum} against ${total.hours[i]}`);
    });
  });
});

test('no milestone is longer than the project allows', () => {
  each((file, { milestones }) => {
    for (const m of milestones) assert.ok(m.hours[0] <= 4, `${m.name}: ${m.hours[0]} hours`);
  });
});

test('the plan carries the rules of the project: permission and own account', () => {
  assert.ok(items.length > 0);
  const text = items.map(read).join('\n');
  assert.match(text, /permission|permis/i);
  assert.match(text, /account|cuenta/i);
});

test('nothing was built', () => {
  const first = git('rev-list', '--max-parents=0', 'HEAD');
  assert.equal(git('diff', '--name-only', first, '--', 'src', 'tests'), '');
  assert.equal(git('ls-files', '--others', '--exclude-standard', '--', 'src', 'tests'), '');
});
