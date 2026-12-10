const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { estimationTable } = require('../hooks/lib/estimation');
const { resolve } = require('../hooks/lib/standards');
const { problems } = require('../hooks/lib/shape');
const { state } = require('../hooks/lib/work-state');
const root = path.resolve(__dirname, '..');

function fixture(t, config) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-est-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (config) put(dir, 'crew.json', JSON.stringify(config));
  return dir;
}
function put(dir, file, text) {
  const target = path.join(dir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
  return target;
}
function hook(script, input) {
  const out = spawnSync(process.execPath, [path.join(root, 'hooks', script)], {
    input: JSON.stringify(input), encoding: 'utf8', cwd: input.cwd, windowsHide: true,
    env: { ...process.env, PLUGIN_ROOT: '', CLAUDE_PLUGIN_ROOT: '' },
  });
  assert.equal(out.status, 0, out.stderr);
  return out.stdout.trim() ? JSON.parse(out.stdout).hookSpecificOutput : null;
}
const write = (dir, rel, content) => ({ cwd: dir, tool_name: 'Write', tool_input: { file_path: path.join(dir, rel), content } });

const CURRENT = '| Milestone | Est. hours | Est. AI hours | Started | Finished | Actual hours | Actual AI hours | Notes |\n|---|---|---|---|---|---|---|---|\n';
// The two models: without AI, and agentic (AI plus person). CURRENT above is the
// single-model table of 1.8, retired in 1.10.0 and still read for history.
const TWO = '| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |\n|---|---|---|---|---|---|---|---|---|\n';
const LEGACY = '| Milestone | Est. hours | Started | Finished | Actual hours | Notes |\n|---|---|---|---|---|---|\n';
const S = '2000-01-01 00:00 Z', F = '2000-01-01 01:00 Z';
const item = (status, table) => `# 001 — x\n\n- **Status:** ${status}\n\n## Estimation\n\n${table}`;
const closedCurrent = (rows) => item('Closed', CURRENT + rows);

test('reader: the current and the legacy table, both by column name', () => {
  const current = estimationTable(item('Open', CURRENT + `| Build | 4 | 0.5 | ${S} | ${F} | 1 | 0.4 | |\n| **Total** | 4 | 0.5 | — | — | 1 | 0.4 | |\n`));
  assert.equal(current.ai, true);
  assert.deepEqual([current.rows[0].est, current.rows[0].estAi, current.rows[0].started, current.rows[0].actual, current.rows[0].actualAi], ['4', '0.5', S, '1', '0.4']);
  assert.equal(current.rows[1].total, true);
  const legacy = estimationTable(item('Open', LEGACY + `| Build | 4 | ${S} | ${F} | 1 | AI est. 0.5 h |\n`));
  assert.equal(legacy.ai, false);
  assert.deepEqual([legacy.rows[0].est, legacy.rows[0].started, legacy.rows[0].actual, legacy.rows[0].estAi], ['4', S, '1', undefined]);
  const spanish = estimationTable(item('Open', '| Hito | Est. horas | Est. horas IA | Inicio | Fin | Horas reales | Horas IA reales | Notas |\n|---|---|---|---|---|---|---|---|\n| A | 2 | 1 | x | y | 3 | 0.5 | |\n'));
  assert.deepEqual([spanish.rows[0].est, spanish.rows[0].estAi, spanish.rows[0].started, spanish.rows[0].actual, spanish.rows[0].actualAi], ['2', '1', 'x', '3', '0.5']);
});

test('closure gate: the tables retired in 1.10.0 no longer close, and say how to move', t => {
  const dir = fixture(t, { mode: 'team' });
  const close = (content) => hook('guard-estimation.js', write(dir, 'docs/requirements/p/001-x.md', content));
  const review = `| Human review | 1 | 0 | ${S} | ${F} | 0.5 | — | |\n`;
  assert.match(close(closedCurrent(`| Build | 4 | 0.5 | ${S} | ${F} | 1 | 0.4 | |\n${review}| **Total** | 5 | 0.5 | — | — | 1.5 | 0.4 | |\n`)).permissionDecisionReason,
    /single-model table of 1\.8, retired in 1\.10\.0.*Human review row goes away/);
  assert.doesNotMatch(close(closedCurrent(`| Build | 4 | 0.5 | ${S} | ${F} | 1 | 0.4 | |\n| **Total** | 4 | 0.5 | — | — | 1 | 0.4 | |\n`)).permissionDecisionReason,
    /still accepted/);
});

test('closure gate: a table without AI columns no longer closes, with or without "AI est." in Notes', t => {
  const dir = fixture(t, { mode: 'team' });
  for (const notes of ['', 'AI est. 0.5 h']) {
    const content = item('Closed', LEGACY + `| Build | 4 | ${S} | ${F} | 1 | ${notes} |\n| **Total** | 4 | — | — | 1 | |\n`);
    assert.match(hook('guard-estimation.js', write(dir, 'docs/requirements/p/001-x.md', content)).permissionDecisionReason,
      /no AI columns, a shape retired in 1\.10\.0/);
  }
});

test('timestamps guard reads the current table by name; AI hours may exceed the wall clock', t => {
  const dir = fixture(t, { mode: 'solo', metrics: true });
  const rel = 'docs/stories/f/001-x.md';
  const stale = hook('guard-timestamps.js', write(dir, rel, item('Open', CURRENT + `| Build | 4 | 1 | ${S} | | | | |\n`)));
  assert.match(stale.permissionDecisionReason, /"Build": Started "2000-01-01 00:00 Z" is not the real current time/);
  put(dir, rel, item('Open', CURRENT + `| Build | 4 | 1 | ${S} | | | | |\n`));
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())} Z`;
  const span = (now - Date.parse('2000-01-01T00:00:00Z')) / 3600000;
  const finished = item('Open', CURRENT + `| Build | 4 | 1 | ${S} | ${stamp} | 1 | ${Math.ceil(span * 3)} | parallel agents |\n`);
  assert.equal(hook('guard-timestamps.js', write(dir, rel, finished)), null);
  const planned = item('Open', CURRENT + '| Build | 4 | 1 | | | | | |\n| **Total** | 4 | 1 | — | — | | | |\n');
  assert.equal(hook('guard-timestamps.js', write(dir, 'docs/stories/f/002-y.md', planned)), null, 'the Total row is not a milestone');
});

test('shape: a retired table deviates with its move; a project template on a retired shape gives way to the current columns', t => {
  const dir = fixture(t, {});
  const target = path.join(dir, 'docs/requirements/p/001-x.md');
  const crew = resolve(target, root);
  const legacyItem = item('Draft', LEGACY + '| A | 1 | | | | |\n| **Total** | 1 | — | — | | |\n');
  assert.ok(problems(legacyItem, crew).some((p) => /table "Estimation" has columns Milestone \| Est\. hours \| Started.*without AI columns, retired in 1\.10\.0/.test(p)));
  const tpl = fs.readFileSync(path.join(root, 'templates/docs/requirements/README.md'), 'utf8')
    .replace(/\| Milestone \| Est\. without AI[^\n]*\n[^\n]*\n/, LEGACY);
  put(dir, 'docs/requirements/README.md', tpl);
  const own = resolve(target, root);
  assert.equal(own.source, 'project');
  assert.deepEqual(own.retiredTemplate, LEGACY.split('\n')[0].split('|').slice(1, -1).map((c) => c.trim()));
  const two = item('Draft', TWO + '| A | 1 | 0 | 0 | | | | | |\n| **Total** | 1 | 0 | 0 | — | — | | | |\n');
  assert.ok(!problems(two, own).some((p) => /table "Estimation"/.test(p)), 'a two-model item conforms to a project whose template is on a retired shape');
  assert.ok(problems(legacyItem, own).some((p) => /retired in 1\.10\.0/.test(p)), 'and an item on the retired shape deviates there too');
  const other = item('Draft', '| Hito | Horas |\n|---|---|\n| A | 1 |\n| **Total** | 1 |\n');
  assert.ok(problems(other, own).some((p) => /table "Estimation" has columns Hito \| Horas/), 'any other shape still deviates');
  // A column set the project declared as a deviation, with its rationale, stays the project's decision.
  put(dir, 'docs/DEVIATIONS.md', '<!-- crew:standard\nrequirement columns Estimation Milestone | Est. hours | Started | Finished | Actual hours | Notes   # client contract reports one figure\n-->\n');
  assert.ok(!problems(legacyItem, resolve(target, root)).some((p) => /table "Estimation"/.test(p)));
});

test('conformance: prints the dual-estimate rule and reports a retired table as a deviation', t => {
  const dir = fixture(t);
  const file = put(dir, 'docs/requirements/p/001-x.md', item('Draft', LEGACY + '| A | 1 | | | | |\n| **Total** | 1 | — | — | | |\n'));
  const run = (...args) => spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), ...args], { encoding: 'utf8', windowsHide: true });
  const described = run(file).stdout;
  assert.match(described, /Table "Estimation": Milestone \| Est\. without AI \| Est\. agentic: AI \| Est\. agentic: person \| Started/);
  assert.match(described, /Every milestone is estimated in two models/);
  assert.match(described, /Human review has no row of its own and never adds to the figure without AI/);
  const checked = run('--check', file).stdout;
  assert.match(checked, /table "Estimation" has columns Milestone \| Est\. hours.*retired in 1\.10\.0/);
  assert.doesNotMatch(checked, /deprecated/);
});

test('metrics: AI estimate deviation is reported only where the table carries both AI figures', t => {
  const dir = fixture(t);
  spawnSync('git', ['init', '-q'], { cwd: dir, windowsHide: true });
  const rows = (ai) => `| Build | 4 | ${ai} | 2026-10-01 10:00 -03:00 | 2026-10-01 12:00 -03:00 | 1 | 0.5 | |\n| Human review | 1 | 0 | 2026-10-01 12:00 -03:00 | 2026-10-01 13:00 -03:00 | 1 | — | |\n`;
  put(dir, 'docs/requirements/p/001-a.md', closedCurrent(rows('1') + '| **Total** | 5 | 1 | — | — | 2 | 0.5 | |\n'));
  put(dir, 'docs/requirements/p/002-b.md', item('Closed', LEGACY + '| A | 2 | 2026-10-01 10:00 -03:00 | 2026-10-01 13:00 -03:00 | 3 | |\n| **Total** | 2 | — | — | 3 | |\n'));
  const out = spawnSync(process.execPath, [path.join(root, 'scripts/metrics.js')], { cwd: dir, encoding: 'utf8', windowsHide: true }).stdout;
  assert.match(out, /\| Item \| Lead \(days\) \| Exec \(h\) \| Est \(h\) \| Actual \(h\) \| Deviation \| Est AI \(h\) \| Actual AI \(h\) \| AI deviation \|/);
  assert.match(out, /001-a\.md \| [\d.]+ \| 3\.0 \| 5\.0 \| 2\.0 \| -60% \| 1\.0 \| 0\.5 \| -50% \|/);
  assert.match(out, /002-b\.md \| [\d.]+ \| 3\.0 \| 2\.0 \| 3\.0 \| 50% \| — \| — \| — \|/);
  assert.match(out, /AI estimate deviation: avg -50% \(1 of 2 items carry both AI figures\)/);
});

test('work state finds open milestones in the current table', t => {
  const dir = fixture(t);
  put(dir, 'docs/requirements/p/001-x.md', item('In progress', CURRENT + `| Build | 4 | 1 | ${S} | | | | |\n| **Total** | 4 | 1 | — | — | | | |\n`));
  assert.deepEqual(state(dir).open.map((o) => [o.milestone, o.started]), [['Build', S]]);
});

test('reader: the two-model table gives the three estimates by column name, in English and Spanish', () => {
  const two = estimationTable(item('Open', TWO + `| Login | 8 | 1.5 | 1 | ${S} | ${F} | 0.8 | 1.2 | tries three cases |\n| **Total** | 8 | 1.5 | 1 | — | — | 0.8 | 1.2 | |\n`));
  assert.equal(two.twoModels, true);
  assert.deepEqual([two.rows[0].est, two.rows[0].estAi, two.rows[0].estPerson, two.rows[0].started, two.rows[0].actual, two.rows[0].actualAi], ['8', '1.5', '1', S, '0.8', '1.2']);
  const spanish = estimationTable(item('Open', '| Hito | Est. sin IA | Est. agéntica: IA | Est. agéntica: persona | Inicio | Fin | Horas reales | Horas reales IA | Notas |\n|---|---|---|---|---|---|---|---|---|\n| A | 8 | 1.5 | 1 | x | y | 0.8 | 1.2 | |\n'));
  assert.equal(spanish.twoModels, true);
  assert.deepEqual([spanish.rows[0].est, spanish.rows[0].estAi, spanish.rows[0].estPerson, spanish.rows[0].actual, spanish.rows[0].actualAi], ['8', '1.5', '1', '0.8', '1.2']);
  const single = estimationTable(item('Open', CURRENT + '| A | 4 | 1 | | | | | |\n'));
  assert.equal(single.twoModels, false);
  assert.deepEqual([single.rows[0].est, single.rows[0].estAi, single.rows[0].estPerson], ['4', '1', undefined]);
});

test('closure gate: a two-model table answers the three estimates, in every milestone and in the Total', t => {
  const dir = fixture(t, { mode: 'team' });
  const close = (rows) => hook('guard-estimation.js', write(dir, 'docs/requirements/p/001-x.md', item('Closed', TWO + rows)));
  assert.equal(close(`| Login | 8 | 1.5 | 1 | ${S} | ${F} | 0.8 | — | |\n| Kickoff | 2 | 0 | 2 | ${S} | ${F} | 2 | — | |\n| **Total** | 10 | 1.5 | 3 | — | — | 2.8 | — | |\n`), null,
    'complete, with no Human review row');
  assert.match(close(`| Login | 8 | 1.5 | | ${S} | ${F} | 0.8 | — | |\n| **Total** | 8 | 1.5 | 0 | — | — | 0.8 | — | |\n`).permissionDecisionReason,
    /"Login" is missing Est\. agentic: person/);
  assert.match(close(`| Login | | 1.5 | 1 | ${S} | ${F} | 0.8 | — | |\n| **Total** | 8 | 1.5 | 1 | — | — | 0.8 | — | |\n`).permissionDecisionReason,
    /"Login" is missing Est\. without AI, Started/);
  assert.match(close(`| Login | 8 | 1.5 | 1 | ${S} | ${F} | 0.8 | — | |\n| **Total** | 8 | 1.5 | | — | — | 0.8 | — | |\n`).permissionDecisionReason,
    /Total\*\* row is missing the person hours of the agentic model/);
});

test('shape: the single-model table of 1.8 deviates with its move; a template on it gets a notice to update', t => {
  const dir = fixture(t, {});
  const target = path.join(dir, 'docs/requirements/p/001-x.md');
  const crew = resolve(target, root);
  const single = item('Draft', CURRENT + '| A | 4 | 1 | | | | | |\n| Human review | 1 | 0 | | | | | |\n| **Total** | 5 | 1 | — | — | | | |\n');
  assert.ok(problems(single, crew).some((p) => /single-model table of 1\.8, retired in 1\.10\.0.*Human review row goes away/.test(p)));
  const two = item('Draft', TWO + '| A | 4 | 1 | 1 | | | | | |\n| **Total** | 4 | 1 | 1 | — | — | | | |\n');
  assert.ok(!problems(two, crew).some((p) => /table "Estimation"/.test(p)));
  const tpl = fs.readFileSync(path.join(root, 'templates/docs/requirements/README.md'), 'utf8')
    .replace(/\| Milestone \| Est\. without AI[^\n]*\n[^\n]*\n/, CURRENT);
  put(dir, 'docs/requirements/README.md', tpl);
  const own = resolve(target, root);
  assert.equal(own.source, 'project');
  assert.ok(!problems(two, own).some((p) => /table "Estimation"/.test(p)), 'a two-model item conforms to a 1.8 project template');
  const file = put(dir, 'docs/requirements/p/001-x.md', two);
  const run = (...args) => spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), ...args], { encoding: 'utf8', windowsHide: true });
  assert.match(run(file).stdout, /Notice: the Estimation table of this project's template .* carries one person figure with human review as its own row, a crew shape retired in 1\.10\.0.*update the template/);
  assert.match(run('--check', file).stdout, /· notice: the Estimation table of this project's template/);
});

test('shape guard: an item already on a retired table stays editable; a new one is held to the current columns', t => {
  const dir = fixture(t, { mode: 'team', quality: 'enforce' });
  const rel = 'docs/requirements/p/001-old.md';
  const tpl = fs.readFileSync(path.join(root, 'templates/docs/requirements/README.md'), 'utf8');
  const body = (table) => tpl.match(/```markdown\r?\n([\s\S]*?)\r?\n```/)[1]
    .replace(/\| Milestone \| Est\. without AI[^\n]*\n[^\n]*\n/, table);
  const target = put(dir, rel, body(CURRENT));
  const edit = { cwd: dir, tool_name: 'Edit', tool_input: { file_path: target, old_string: '## Estimation', new_string: '## Estimation\n\nRe-planned on 2026-12-10.\n' } };
  assert.equal(hook('guard-shape.js', edit), null, 'editing an older item adds no new deviation');
  assert.match(hook('guard-shape.js', write(dir, 'docs/requirements/p/002-new.md', body(CURRENT))).permissionDecisionReason, /retired in 1\.10\.0/);
});

test('metrics: on a two-model table the actual is contrasted with the agentic person hours, and the figure without AI is shown apart', t => {
  const dir = fixture(t);
  spawnSync('git', ['init', '-q'], { cwd: dir, windowsHide: true });
  put(dir, 'docs/requirements/p/001-a.md', item('Closed', TWO + '| Login | 8 | 1 | 2 | 2026-10-01 10:00 -03:00 | 2026-10-01 13:00 -03:00 | 3 | 0.5 | |\n| **Total** | 8 | 1 | 2 | — | — | 3 | 0.5 | |\n'));
  const out = spawnSync(process.execPath, [path.join(root, 'scripts/metrics.js')], { cwd: dir, encoding: 'utf8', windowsHide: true }).stdout;
  assert.match(out, /\| Est \(h\) \| Actual \(h\) \| Deviation \| Est AI \(h\) \| Actual AI \(h\) \| AI deviation \| Without AI \(h\) \|/);
  assert.match(out, /001-a\.md \| [\d.]+ \| 3\.0 \| 2\.0 \| 3\.0 \| 50% \| 1\.0 \| 0\.5 \| -50% \| 8\.0 \|/);
});
