const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { resolve } = require('../hooks/lib/standards');
const root = path.resolve(__dirname, '..');

function fixture(t, config) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-conf-'));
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
function run(script, input) {
  const out = spawnSync(process.execPath, [path.join(root, script)], {
    input: JSON.stringify(input), encoding: 'utf8', cwd: input.cwd, windowsHide: true,
    env: { ...process.env, PLUGIN_ROOT: '', CLAUDE_PLUGIN_ROOT: '' },
  });
  assert.equal(out.status, 0, out.stderr);
  return out.stdout.trim() ? JSON.parse(out.stdout).hookSpecificOutput : null;
}
const write = (dir, rel, content) => ({ cwd: dir, tool_name: 'Write', tool_input: { file_path: path.join(dir, rel), content } });
const twoColumn = '# 001 — x\n\n- **Status:** Draft\n\n## Estimation\n\n| Hito | Est. horas |\n|---|---|\n| A | 2 |\n';
const PROJECT_TEMPLATE = '# Requirements\n\n## Requirement template\n\n```markdown\n# NNN — t\n\n- **Estado:** Draft\n\n## Contexto\n\n## Estimation\n\n| Hito | Horas |\n|---|---|\n| **Total** | |\n```\n';

test('resolver: crew template by default, project template wins, deviations apply with rationale only', t => {
  const dir = fixture(t);
  const target = path.join(dir, 'docs/requirements/p/001-x.md');
  const crew = resolve(target, root);
  assert.equal(crew.source, 'crew');
  assert.deepEqual(crew.tables.Estimation, ['Milestone', 'Est. without AI', 'Est. agentic: AI', 'Est. agentic: person', 'Started', 'Finished', 'Actual hours', 'Actual AI hours', 'Notes']);
  put(dir, 'docs/requirements/README.md', PROJECT_TEMPLATE);
  put(dir, 'docs/DEVIATIONS.md', '<!-- crew:standard\nrequirement omit section Contexto   # this team writes context in the plan README\nrequirement omit header Estado\n-->\n');
  const own = resolve(target, root);
  assert.equal(own.source, 'project');
  assert.deepEqual(own.tables.Estimation, ['Hito', 'Horas']);
  assert.ok(!own.sections.includes('Contexto'));
  assert.ok(own.header.includes('Estado'), 'a deviation without rationale is ignored');
  assert.equal(own.invalid.length, 1);
});

test('shape guard: notice without crew.json and in advise/solo, deny in team enforce, silent when off', t => {
  for (const [config, expected] of [[null, 'notice'], [{ quality: 'advise' }, 'notice'],
    [{ mode: 'solo', quality: 'enforce' }, 'notice'], [{ mode: 'team', quality: 'enforce' }, 'deny'], [{ quality: 'off' }, 'none']]) {
    const dir = fixture(t, config);
    const out = run('hooks/guard-shape.js', write(dir, 'docs/requirements/p/001-x.md', twoColumn));
    if (expected === 'none') assert.equal(out, null);
    else if (expected === 'deny') assert.match(out.permissionDecisionReason, /Hito \| Est\. horas; the standard is Milestone/);
    else assert.match(out.additionalContext, /Total\*\* row/);
    if (expected === 'notice') assert.equal(out.permissionDecision, undefined);
  }
});

test('shape guard: a declared deviation is not reported; README indexes are not work items', t => {
  const dir = fixture(t, { mode: 'team', quality: 'enforce' });
  put(dir, 'docs/DEVIATIONS.md', '<!-- crew:standard\nrequirement omit section Verification   # verified in the release checklist\n-->\n');
  const ok = fs.readFileSync(path.join(root, 'docs/requirements/ecc-adoption/002-catalog-integrity.md'), 'utf8')
    .replace(/## Verification[\s\S]*?## Changes/, '## Changes')
    // A delivered item of this repository, on the table retired in 1.10.0: a new item copies its body on the current columns.
    .replace(/\| Milestone \| Est\. hours \| Started \| Finished \| Actual hours \| Notes \|\r?\n\|[-|]+\|/,
      '| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |\n|---|---|---|---|---|---|---|---|---|');
  assert.equal(run('hooks/guard-shape.js', write(dir, 'docs/requirements/p/002-x.md', ok)), null);
  assert.equal(run('hooks/guard-shape.js', write(dir, 'docs/requirements/p/README.md', twoColumn)), null);
});

test('shape guard: editing an item that already deviated is judged only on what the edit adds', t => {
  const dir = fixture(t, { mode: 'team', quality: 'enforce' });
  const target = put(dir, 'docs/stories/f/001-old.md', '# 001\n\n- **Status:** Draft\n\nlegacy body\n');
  const edit = { cwd: dir, tool_name: 'Edit', tool_input: { file_path: target, old_string: 'legacy body', new_string: 'legacy body, reworded' } };
  assert.equal(run('hooks/guard-shape.js', edit), null);
  const worse = { ...edit, tool_input: { ...edit.tool_input, new_string: 'x\n\n## Estimation\n\n| Hito | Est. horas |\n|---|---|\n| A | 1 |\n' } };
  assert.equal(run('hooks/guard-shape.js', worse).permissionDecision, 'deny');
});

test('Codex apply_patch reaches the same shape decision; conformance.js reports and exits non-zero', t => {
  const dir = fixture(t, { mode: 'team', quality: 'enforce' });
  const body = twoColumn.trimEnd().split('\n').map(l => '+' + l).join('\n');
  const out = run('hooks/codex-pre-tool.js', { cwd: dir, tool_name: 'apply_patch',
    tool_input: { command: `*** Begin Patch\n*** Add File: docs/requirements/p/001-x.md\n${body}\n*** End Patch` } });
  assert.equal(out.permissionDecision, 'deny');
  const file = put(dir, 'docs/requirements/p/001-x.md', twoColumn);
  const cli = spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), '--check', file], { encoding: 'utf8' });
  assert.equal(cli.status, 1);
  assert.match(cli.stdout, /does not conform/);
});

test('conformance.js prints where the project declares its planning principles, once it holds one', t => {
  const dir = fixture(t);
  const item = path.join(dir, 'docs/stories/f/001-x.md');
  const show = () => spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), item], { encoding: 'utf8' }).stdout;
  assert.doesNotMatch(show(), /Planning principles/, 'no requirements README');
  const scaffold = fs.readFileSync(path.join(root, 'templates/docs/requirements/README.md'), 'utf8');
  const readme = put(dir, 'docs/requirements/README.md', scaffold);
  assert.match(scaffold, /^## Planning and estimation principles$/m);
  assert.doesNotMatch(show(), /Planning principles/, 'the scaffolded section is empty');
  assert.ok(resolve(path.join(dir, 'docs/requirements/p/001-x.md'), root).tables.Estimation, 'the template still parses');
  fs.writeFileSync(readme, PROJECT_TEMPLATE + '\n## Principios de planificación y estimación\n\n1. **El modelo de datos es un hito propio.** (2026-11-25)\n\n## Convenciones\n\n- otra cosa\n');
  const out = show();
  assert.ok(out.includes(`Planning principles of this project: ${readme} § Principios de planificación y estimación.`), out);
  assert.match(out, /dated, in the same change/);
  const skill = fs.readFileSync(path.join(root, 'skills/planning/SKILL.md'), 'utf8');
  assert.match(skill, /Read that section before writing a line/);
  assert.match(skill, /in the same change|in the change that fixes the plan/);
});

test('off-repo plan nudge: notice for an hours table, silent when it links its work items or only reads', t => {
  const dir = fixture(t);
  const call = (tool_name, tool_input) => run('hooks/nudge-offrepo-plan.js', { cwd: dir, tool_name, tool_input });
  const plan = { batch: [{ payload: { content: '## Plan\n\n| Hito | Est. horas |\n|---|---|\n| A | 2 |' } }] };
  assert.match(call('mcp__docs__batch', plan).additionalContext, /outside the repo/);
  const linked = { batch: [{ payload: { content: 'Fuente: docs/requirements/ecc-adoption/\n\n| Req | Est. hours |\n|---|---|' } }] };
  assert.equal(call('mcp__docs__batch', linked), null);
  assert.equal(call('mcp__docs__read', plan), null);
  assert.equal(call('mcp__docs__batch', { note: 'hello' }), null);
  assert.equal(call('Artifact', { action: 'list' }), null);
  const page = put(dir, 'plan.html', '<table><tr><td>| Milestone | Est. hours |</td></tr></table>');
  assert.match(call('Artifact', { file_path: page }).additionalContext, /planning/);
});

test('the shared role rules and the baseline route plans to the planning craft', () => {
  assert.match(fs.readFileSync(path.join(root, 'standards/role-context.md'), 'utf8'), /Load the `planning` skill before a plan[^.]*effective standard over any other format/);
  const baseline = fs.readFileSync(path.join(root, 'standards/session-context.md'), 'utf8');
  assert.match(baseline, /load the `planning` skill first and live in the repo/);
  assert.ok(fs.existsSync(path.join(root, 'skills/planning/SKILL.md')));
});

test('person time: --check notices rows whose Notes do not say what the person does, and never blocks', t => {
  const dir = fixture(t);
  const head = '# 001 — x\n\n- **Status:** Draft\n\n## Context\n\nx\n\n## Estimation\n\n' +
    '| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |\n' +
    '|---|---|---|---|---|---|---|---|---|\n';
  const rows = '| Entry screen | 3 | 0.5 | 0.25 | | | | | Looks at the entry screen and its empty state in a local browser, 15 min |\n' +
    '| Classify files | 2 | 0.3 | 0.5 | | | | | Review |\n' +
    '| Parser | 4 | 0.6 | 0 | | | | | Covered by the parser unit tests |\n' +
    '| **Total** | 9 | 1.4 | 0.75 | — | — | | | |\n';
  const item = put(dir, 'docs/requirements/p/001-x.md', head + rows);
  const out = spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), '--check', item], { encoding: 'utf8' });
  const clean = put(dir, "docs/requirements/p/002-x.md", head + rows.replace("| Review |", "| Approves the list of 15 files the agent prepared, 5 min |"));
  const quiet = spawnSync(process.execPath, [path.join(root, "scripts/conformance.js"), "--check", clean], { encoding: "utf8" });
  assert.doesNotMatch(quiet.stdout, /notice:/);
  assert.equal(out.status, quiet.status, "the notice does not change the exit code");
  assert.match(out.stdout, /notice: milestone "Classify files" has person time/);
  assert.doesNotMatch(out.stdout, /"Entry screen"|"Parser"|"\*\*Total\*\*"/);
  const skill = fs.readFileSync(path.join(root, 'skills/planning/SKILL.md'), 'utf8');
  assert.doesNotMatch(skill, /one hour per|about one hour/i, 'the one-hour anchor is gone');
  assert.match(skill, /Person time is an action, timed/);
  const template = fs.readFileSync(path.join(root, 'templates/docs/requirements/README.md'), 'utf8');
  assert.doesNotMatch(template, /about one hour/i);
});

test('human test: --check notices manual rows without a guide; task-closure asks for it before closing', t => {
  const dir = fixture(t);
  const base = '# 001 — x\n\n- **Status:** Draft\n\n## Verification\n\n| Scenario | Level | Harness | Artifact | Status |\n|---|---|---|---|---|\n' +
    '| Login with a locked account | manual | none | — | planned |\n| Parser rejects bad input | unit | node:test | tests/p.test.js | planned |\n';
  const check = file => spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), '--check', file], { encoding: 'utf8' });
  const bare = check(put(dir, 'docs/requirements/p/001-x.md', base));
  assert.match(bare.stdout, /notice: manual scenario "Login with a locked account" has no entry in ## Human test/);
  assert.doesNotMatch(bare.stdout, /Parser rejects/);
  const partial = check(put(dir, 'docs/requirements/p/002-x.md', base + '\n## Human test\n\n### Login with a locked account\n\n- **Steps:**\n  1. Open /login.\n'));
  assert.match(partial.stdout, /lacks an expected result/);
  const full = check(put(dir, 'docs/requirements/p/003-x.md', base + '\n## Human test\n\n### Login with a locked account\n\n- **Setup:** seed account.\n- **Steps:**\n  1. Open /login.\n- **Expected:** the form says the account is locked.\n'));
  assert.doesNotMatch(full.stdout, /Human test/);
  assert.equal(bare.status, full.status, 'the notice does not change the exit code');
  const closure = fs.readFileSync(path.join(root, 'skills/task-closure/SKILL.md'), 'utf8');
  assert.match(closure, /## Ask for the human test/);
  assert.match(closure, /never reported as closed/);
  assert.match(fs.readFileSync(path.join(root, 'skills/execution/SKILL.md'), 'utf8'), /The human test closes the loop/);
});

test('repeated ratio: --check notices an AI figure derived from the figure without AI, per work item and per plan, and never blocks', t => {
  const dir = fixture(t);
  const head = '# 001 — x\n\n- **Status:** Draft\n\n## Context\n\nx\n\n## Estimation\n\n' +
    '| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |\n' +
    '|---|---|---|---|---|---|---|---|---|\n';
  const table = rows => head + rows.map(([m, est, ai]) => `| ${m} | ${est} | ${ai} | 0 | | | | | 3 files; covered by the unit tests |\n`).join('') +
    '| **Total** | | | | — | — | | | |\n';
  const check = (...files) => spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), '--check', ...files], { encoding: 'utf8' });
  const derived = put(dir, 'docs/requirements/p/001-x.md', table([['A', 5, 1], ['B', 10, 2], ['C', 2.5, 0.5], ['D', 4, 1.5], ['E', 3, 0.6]]));
  const out = check(derived);
  assert.match(out.stdout, /notice: 4 of 5 milestones carry Est\. agentic: AI at 0\.2 of Est\. without AI/);
  const reasoned = put(dir, 'docs/requirements/p/002-x.md', table([['A', 5, 0.4], ['B', 10, 2], ['C', 2.5, 0.9], ['D', 4, 1.5], ['E', 3, 0.6]]));
  const quiet = check(reasoned);
  assert.doesNotMatch(quiet.stdout, /notice:/);
  assert.equal(out.status, quiet.status, 'the notice does not change the exit code');
  // Each item alone has too few rows to tell; together the plan repeats the ratio.
  const one = put(dir, 'docs/requirements/p/003-x.md', table([['A', 4, 1], ['B', 8, 2], ['C', 3, 1.2]]));
  const two = put(dir, 'docs/requirements/p/004-x.md', table([['D', 2, 0.5], ['E', 6, 1.5], ['F', 5, 0.7]]));
  const plan = check(one, two);
  assert.match(plan.stdout, /plan \(2 work items\): notice: 4 of 6 milestones carry Est\. agentic: AI at 0\.25/);
  assert.doesNotMatch(check(one).stdout, /notice:/);
  const skill = fs.readFileSync(path.join(root, 'skills/planning/SKILL.md'), 'utf8');
  for (const rule of ['Estimate from the inventory', 'AI time is estimated on its own', 'Calibrate with what was recorded',
    'A critical review comes before delivery', 'The plan ends in local']) assert.match(skill, new RegExp(rule));
});

test('estimate review: --check notices an approved plan whose review was not written down, and never blocks', t => {
  const dir = fixture(t);
  const item = (status, change) => `# 001 — x\n\n- **Status:** ${status}\n\n## Context\n\nx\n\n## Estimation\n\n` +
    '| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |\n' +
    '|---|---|---|---|---|---|---|---|---|\n| A | 5 | 1 | 0 | | | | | 3 files; covered by the unit tests |\n| **Total** | 5 | 1 | 0 | — | — | | | |\n' +
    `\n## Changes\n\n- ${change}\n`;
  const check = (name, ...args) => spawnSync(process.execPath, [path.join(root, 'scripts/conformance.js'), '--check', put(dir, `docs/requirements/p/${name}.md`, item(...args))], { encoding: 'utf8' });
  const NOTICE = /does not say who reviewed the estimate/;
  const missing = check('001-x', 'Ready', '2026-12-24: created.');
  assert.match(missing.stdout, NOTICE);
  assert.match(check('002-x', 'In progress', '2026-12-24: scope reviewed.').stdout, NOTICE);
  assert.doesNotMatch(check('003-x', 'Draft', '2026-12-24: created.').stdout, NOTICE);
  const written = check('004-x', 'Ready', '2026-12-24: estimate reviewed by Ana: 8 h → 5 h without AI; reuses the screen.');
  assert.doesNotMatch(written.stdout, NOTICE);
  assert.doesNotMatch(check('005-x', 'Ready', '2026-12-24: estimación revisada por Ana: 5 h → 5 h sin IA.').stdout, NOTICE);
  assert.equal(missing.status, written.status, 'the notice does not change the exit code');
  const { validationRecorded } = require('../hooks/lib/work-status');
  assert.equal(validationRecorded(item('Delivered', '2026-12-24: estimación validada por Ana: 5 h → 5 h.')), false, 'reviewing the plan does not validate the delivery');
  assert.equal(validationRecorded(item('Delivered', '2026-12-24: validated by Ana in the browser.')), true);
});
