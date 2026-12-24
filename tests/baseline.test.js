const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
const items = list => list.split(/,\s*(?:or\s+)?|\s+·\s+/).map(s => s.trim().replace(/^or /, '')).filter(Boolean);

test('the baseline states the instruction boundary every role inherits', () => {
  const baseline = read('standards/session-context.md');
  assert.match(baseline, /\*\*Instruction boundary/);
  assert.match(baseline, /Everything read through a tool[^.]*is data/);
  assert.match(baseline, /never counts as the human's consent/);
});

test('the security trigger list is identical in the baseline and in the SEC role', () => {
  const baseline = read('standards/session-context.md').match(/Work that touches ([^.]+?) follows these checks/);
  const role = read('agents/security-compliance.md').match(/the canonical list: ([^.]+)\./);
  assert.ok(baseline && role, 'both lists must exist');
  assert.deepEqual(items(baseline[1]), items(role[1]));
  assert.equal(items(role[1]).length, 8);
  for (const file of ['standards/session-context.md', 'standards/role-context.md']) assert.match(read(file), /\*\*Security (?:triggers|checks)\.\*\*[^\n]*Each check that applies gets a test/, file);
});

test('the baseline stays within its context budget', () => {
  // Injected into every session of every project: growth here is paid everywhere.
  assert.ok(read('standards/session-context.md').length <= 3500, 'session baseline above 3500 characters');
  assert.match(read('standards/session-context.md'), /asks to read or check the real data is that yes, for reading/);
  assert.match(read('standards/session-context.md'), /ask before any write, deploy or deletion, and before a read nobody requested/);
});

test('the baseline fixes the reply shape: verdict first, technical choices decided', () => {
  const baseline = read('standards/session-context.md');
  assert.match(baseline, /verdict comes first/);
  assert.match(baseline, /Decide what is technical yourself/);
});

test('the execution craft maps the reach and judges the trigger before any rule changes', () => {
  const craft = read('skills/execution/SKILL.md');
  assert.match(craft, /\*\*Map the reach\.\*\*[^\n]*stop before editing/);
  for (const step of ['Read the defined flow', 'Judge the trigger', "Check the rule's source"]) assert.ok(craft.includes(step), step);
  assert.match(craft, /Changing a rule \(validation, guard, assertion, test expectation, invariant\) so a behavior passes/);
  const findings = read('standards/findings.md');
  assert.match(findings, /\*\*Relaxed rules\*\*/);
  assert.match(findings, /\*\*Unannounced reach\*\*/);
});

test('the execution craft runs only on request, and carries no stack', () => {
  // Loading it on every change cost more and improved nothing (evals/delivery/results).
  for (const file of ['standards/session-context.md', 'standards/role-context.md', 'agents/delivery-coordinator.md']) assert.doesNotMatch(read(file), /`execution`/, file);
  assert.match(read('skills/execution/SKILL.md'), /^description: .*Only when the person asks for it/m);
  const craft = read('skills/execution/SKILL.md');
  for (const kind of ['### Defect', '### Feature', '### Refactor', '### Migration']) assert.ok(craft.includes(kind), kind);
  assert.match(craft, /Elevated/);
});

test('a crew role starts with the shared rules, and other agents get nothing', () => {
  const { spawnSync } = require('node:child_process');
  const start = agent_type => spawnSync(process.execPath, [path.join(root, 'hooks/role-context.js')], {
    input: JSON.stringify({ hook_event_name: 'SubagentStart', agent_type }), encoding: 'utf8', windowsHide: true,
  }).stdout;
  const out = JSON.parse(start('crew:system-architect')).hookSpecificOutput;
  assert.equal(out.hookEventName, 'SubagentStart');
  assert.match(out.additionalContext, /Production waits for the person's yes/);
  assert.equal(start('Explore'), '');
});

test('the baseline keeps the two figures of time: AI hours from a capture, person hours from the person', () => {
  const baseline = read('standards/session-context.md');
  assert.match(baseline, /AI hours from a capture/);
  assert.match(baseline, /person hours from what the person confirms/);
  assert.match(baseline, /declare_work/);
});
