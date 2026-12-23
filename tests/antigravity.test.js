const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { build } = require('../scripts/package-antigravity');
const { translate } = require('../hooks/antigravity');
const { applyEvent } = require('../hooks/lib/activity-rules');

const MIN = 60000;
const ACTIVITY = '11111111-2222-4333-8444-555555555555';

// Runs native Antigravity events through the adapter and the capture rules
// with a fake clock, and returns the intervals they leave.
function play(events) {
  let state = {};
  const out = [];
  const ctx = { sessionId: 'c1', projectId: 'p', newId: () => 'id' };
  for (const [minute, name, extra] of events) {
    const now = minute * MIN;
    const e = translate(name, { conversationId: 'c1', cwd: '/repo', ...extra }, state, now);
    if (e) {
      const event = e.tool_name && e.tool_name.endsWith('declare_work')
        ? { name: 'Declare', taskId: e.tool_input.activityId } : { name: e.hook_event_name };
      const step = applyEvent(state, event, now, ctx);
      state = step.state;
      out.push(...step.intervals);
    }
    if (Number.isFinite(state.promptAt)) state.lastSeenAt = now;
  }
  return out.map((i) => [i.kind, (Date.parse(i.endedAt) - Date.parse(i.startedAt)) / MIN, i.declaredTaskId]);
}

test('AI time runs from the first model call of a turn to its end, and person time between turns', () => {
  assert.deepEqual(play([
    [0, 'SessionStart'], [2, 'PreInvocation'], [4, 'PreInvocation'],
    [5, 'PostToolUse', { toolCall: { name: 'mcp_factory_declare_work', args: { activityId: ACTIVITY } } }],
    [9, 'PreInvocation'], [12, 'Stop'], [17, 'PreInvocation'], [20, 'Stop'],
  ]), [['human', 2, undefined], ['agent', 10, ACTIVITY], ['human', 5, ACTIVITY], ['agent', 3, ACTIVITY]]);
});

test('a turn interrupted without a Stop does not count the hours until the next one', () => {
  const agent = play([[0, 'SessionStart'], [1, 'PreInvocation'], [240, 'PreInvocation'], [243, 'Stop']]).filter(([k]) => k === 'agent');
  assert.deepEqual(agent.map(([, m]) => m), [3]);
});

test('a long turn with signs of life stays whole', () => {
  const agent = play([[0, 'SessionStart'], [1, 'PreInvocation'], [12, 'PreInvocation'], [24, 'PreInvocation'], [30, 'Stop']]).filter(([k]) => k === 'agent');
  assert.deepEqual(agent.map(([, m]) => m), [29]);
});

test('the package carries the crafts, the roles with their shared rules, the baseline and the capture', t => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-agy-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const dir = build(path.join(base, 'crew'));
  const read = (...p) => fs.readFileSync(path.join(dir, ...p), 'utf8');
  assert.deepEqual(fs.readdirSync(path.join(dir, 'skills')).sort(), ['design', 'execution', 'planning', 'task-closure', 'writing']);
  assert.match(read('rules', 'crew.md'), /trigger: always_on[\s\S]*Time is recorded as the work happens/);
  assert.match(read('agents', 'system-architect.md'), /how a role works/);
  const hooks = Object.values(JSON.parse(read('hooks.json')))[0];
  assert.deepEqual(Object.keys(hooks).sort(), ['PostToolUse', 'PreInvocation', 'SessionStart', 'Stop']);
  const run = spawnSync(process.execPath, [path.join(dir, 'hooks', 'antigravity.js'), 'Stop'], {
    input: JSON.stringify({ conversationId: 'c1', cwd: base }), encoding: 'utf8', windowsHide: true, env: { ...process.env, HOME: base, USERPROFILE: base } });
  assert.equal(run.stdout, '{}', run.stderr);
});

test('writing a file marks the work item being edited, and reading one does not', () => {
  const call = (name) => translate('PostToolUse', { conversationId: 'c1', cwd: '/repo', toolCall: { name, args: { Path: '/repo/docs/requirements/a/001-x.md' } } }, {}, 0);
  assert.equal(call('write_file').tool_input.file_path, '/repo/docs/requirements/a/001-x.md');
  assert.equal(call('edit_file').tool_name, 'Edit');
  assert.equal(call('read_file'), null);
});
