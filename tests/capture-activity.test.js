const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const { applyEvent, taskHintFor } = require('../hooks/lib/activity-rules');
const root = path.resolve(__dirname, '..');
const PROJECT = '11111111-2222-4333-8444-555555555555';
const TASK = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const MIN = 60000;
const T0 = Date.parse('2026-09-28T10:00:00Z');

function tmp(t, name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `crew-${name}-`));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function put(dir, file, text) {
  const target = path.join(dir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
  return target;
}
// A project in factory mode plus an isolated ~/.crew.
function project(t, factory = { projectId: PROJECT, url: 'http://127.0.0.1:9' }) {
  const dir = tmp(t, 'repo');
  put(dir, 'crew.json', JSON.stringify({ mode: 'team', factory }));
  return { dir, home: tmp(t, 'home') };
}
function env(home, extra = {}) {
  return { ...process.env, CREW_HOME: home, FACTORY_TOKEN: '', CREW_CAPTURE: '', CREW_FACTORY_ENV: '', CREW_FACTORY_URL: '', ...extra };
}
function runSync(input, home, extra) {
  const run = spawnSync(process.execPath, [path.join(root, 'hooks/capture-activity.js')], {
    input: typeof input === 'string' ? input : JSON.stringify(input), encoding: 'utf8',
    env: env(home, extra), windowsHide: true,
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout, '');
  return run;
}
function runAsync(input, home, extra) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(root, 'hooks/capture-activity.js')], { env: env(home, extra), windowsHide: true });
    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.on('close', (status) => resolve({ status, stdout }));
    child.stdin.end(JSON.stringify(input));
  });
}
function queued(home) {
  const file = path.join(home, 'activity', 'queue.jsonl');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
}
function seedState(home, sessionId, state) {
  put(home, `activity/${sessionId}.json`, JSON.stringify(state));
}

test('scripted events build human time on the person turn and agent time on the reply, never overlapping', () => {
  let n = 0;
  const ctx = { sessionId: 's1', projectId: PROJECT, newId: () => `id-${++n}` };
  let state = {};
  const out = [];
  for (const [name, at] of [['SessionStart', 0], ['UserPromptSubmit', 5], ['Stop', 10],
    ['UserPromptSubmit', 40], ['Stop', 41], ['SessionEnd', 42],
    ['SessionStart', 60], ['UserPromptSubmit', 62], ['Stop', 82], ['UserPromptSubmit', 90],
    ['UserPromptSubmit', 95], ['UserPromptSubmit', 200]]) {
    const step = applyEvent(state, { name }, T0 + at * MIN, ctx);
    state = step.state;
    out.push(...step.intervals.map((i) => [i.kind, (Date.parse(i.startedAt) - T0) / MIN, (Date.parse(i.endedAt) - T0) / MIN]));
  }
  assert.deepEqual(out, [
    ['human', 0, 5], ['agent', 5, 10],
    // Back to type after 30 minutes: the first 15 are the person's (reading, reviewing).
    ['human', 10, 25],
    ['agent', 40, 41], ['human', 41, 42],
    // A 20-minute reply stays agent time and the person's turn after it still counts.
    ['human', 60, 62], ['agent', 62, 82], ['human', 82, 90],
    // An interrupted turn closes its run; one pending past the idle cut is dropped.
    ['agent', 90, 95],
  ]);
});

test('an edit to a story sets the task hint without counting as presence', t => {
  const { dir } = project(t);
  const story = put(dir, 'docs/stories/login/001-sign-in.md', `# 001\n\n- **Status:** In progress\n- **Factory task:** ${TASK}\n`);
  const hint = taskHintFor(dir, story, dir);
  assert.deepEqual(hint, { taskId: TASK, taskRef: { system: 'repo', externalKey: `${path.basename(dir)}:docs/stories/login/001-sign-in.md` } });
  assert.equal(taskHintFor(dir, put(dir, 'src/app.js', 'x'), dir), null);
  const ctx = { sessionId: 's', projectId: PROJECT, newId: () => 'id' };
  const start = applyEvent({}, { name: 'SessionStart' }, T0, ctx).state;
  const edited = applyEvent(start, { name: 'PostToolUse', hint }, T0 + 20 * MIN, ctx);
  assert.equal(edited.intervals.length, 0);
  assert.equal(edited.state.lastEventAt, T0);
  const next = applyEvent(edited.state, { name: 'UserPromptSubmit' }, T0 + 5 * MIN, ctx).intervals[0];
  assert.equal(next.taskId, TASK);
  assert.equal(next.projectId, PROJECT);
  assert.equal(next.sessionId, 's');
});

test('without a token, paused, outside factory mode or on garbage input it stays silent and writes nothing', t => {
  const { dir, home } = project(t);
  const event = { session_id: 's', hook_event_name: 'UserPromptSubmit', cwd: dir };
  runSync(event, home);
  runSync(event, home, { FACTORY_TOKEN: 'fct_x', CREW_CAPTURE: 'off' });
  runSync('not json', home, { FACTORY_TOKEN: 'fct_x' });
  const plain = tmp(t, 'plain');
  put(plain, 'crew.json', JSON.stringify({ mode: 'team' }));
  runSync({ ...event, cwd: plain }, home, { FACTORY_TOKEN: 'fct_x' });
  const paused = project(t, { projectId: PROJECT, capture: false });
  runSync({ ...event, cwd: paused.dir }, paused.home, { FACTORY_TOKEN: 'fct_x' });
  assert.equal(fs.existsSync(path.join(home, 'activity')), false);
  assert.equal(fs.existsSync(path.join(paused.home, 'activity')), false);
});

test('prompt content is never captured and an offline flush keeps the queue', t => {
  const { dir, home } = project(t);
  put(home, 'factory-token', 'fct_from_file\n');
  seedState(home, 's2', { lastEventAt: Date.now() - 2 * MIN, promptAt: Date.now() - MIN });
  runSync({ session_id: 's2', hook_event_name: 'Stop', cwd: dir, prompt: 'SECRET PROMPT',
    last_assistant_message: 'SECRET ANSWER', transcript_path: put(dir, 't.jsonl', 'SECRET') }, home);
  const items = queued(home);
  assert.deepEqual(items.map((i) => i.kind), ['agent']);
  const raw = fs.readFileSync(path.join(home, 'activity', 'queue.jsonl'), 'utf8');
  assert.equal(raw.includes('SECRET'), false);
  for (const item of items) assert.deepEqual(Object.keys(item).sort(), ['endedAt', 'id', 'kind', 'projectId', 'sessionId', 'startedAt']);
});

function server(t, status) {
  const received = [];
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      received.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(body) });
      res.writeHead(status, { 'Content-Type': 'application/json' }).end('{"status":true}');
    });
  });
  t.after(() => srv.close());
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () =>
    resolve({ url: `http://127.0.0.1:${srv.address().port}/api/v1`, received })));
}

test('flush posts batches with the bearer token and empties the queue; SessionEnd drops state', async t => {
  const api = await server(t, 202);
  const { dir, home } = project(t, { projectId: PROJECT, url: api.url + '/' });
  seedState(home, 's3', { lastEventAt: Date.now() - 3 * MIN, promptAt: null });
  const run = await runAsync({ session_id: 's3', hook_event_name: 'SessionEnd', cwd: dir }, home, { FACTORY_TOKEN: 'fct_env' });
  assert.equal(run.status, 0);
  assert.equal(run.stdout, '');
  assert.equal(api.received.length, 1);
  assert.equal(api.received[0].url, '/api/v1/activity/intervals');
  assert.equal(api.received[0].auth, 'Bearer fct_env');
  assert.equal(api.received[0].body.intervals[0].kind, 'human');
  assert.deepEqual(queued(home), []);
  assert.equal(fs.existsSync(path.join(home, 'activity', 's3.json')), false);
});

test('a validation rejection drops the batch and logs one line; stale intervals never leave', async t => {
  const api = await server(t, 400);
  const { dir, home } = project(t, { projectId: PROJECT, url: api.url });
  const old = new Date(Date.now() - 50 * 86400000).toISOString();
  put(home, 'activity/queue.jsonl', JSON.stringify({ id: TASK, kind: 'human', startedAt: old, endedAt: old }) + '\n');
  seedState(home, 's4', { lastEventAt: Date.now() - MIN, promptAt: null });
  await runAsync({ session_id: 's4', hook_event_name: 'Stop', cwd: dir }, home, { FACTORY_TOKEN: 'fct_env' });
  assert.equal(api.received.length, 1);
  assert.equal(api.received[0].body.intervals.length, 1);
  assert.deepEqual(queued(home), []);
  const log = fs.readFileSync(path.join(home, 'activity', 'errors.log'), 'utf8').trim().split('\n');
  assert.equal(log.length, 2);
});

test('SessionStart prunes session state older than 48 h and never the queue or the status', t => {
  const { dir, home } = project(t);
  const old = (Date.now() - 72 * 3600000) / 1000;
  const stale = put(home, 'activity/dead-session.json', '{}');
  const fresh = put(home, 'activity/live-session.json', '{}');
  const status = put(home, 'activity/status.json', '{"problem":"no-person"}');
  fs.utimesSync(status, old, old);
  const interval = { id: TASK, kind: 'human', startedAt: new Date(Date.now() - MIN).toISOString(), endedAt: new Date().toISOString() };
  const queue = put(home, 'activity/queue.jsonl', JSON.stringify(interval) + '\n');
  fs.utimesSync(stale, old, old);
  fs.utimesSync(queue, old, old);
  runSync({ session_id: 's5', hook_event_name: 'SessionStart', cwd: dir }, home, { FACTORY_TOKEN: 'fct_x' });
  assert.equal(fs.existsSync(stale), false);
  assert.equal(fs.existsSync(fresh), true);
  assert.equal(fs.existsSync(status), true);
  assert.deepEqual(queued(home).map((i) => i.id), [TASK]);
});

test('a Codex apply_patch edit to a story sets the same task hint', t => {
  const { dir, home } = project(t);
  put(dir, 'docs/stories/f/001-x.md', `# 001\n- **Factory task:** ${TASK}\n`);
  const command = '*** Begin Patch\n*** Update File: src/a.js\n@@\n-a\n+b\n' +
    '*** Update File: docs/stories/f/001-x.md\n@@\n-x\n+y\n*** End Patch';
  runSync({ session_id: 's6', hook_event_name: 'PostToolUse', cwd: dir, tool_name: 'apply_patch', tool_input: { command } },
    home, { FACTORY_TOKEN: 'fct_x' });
  const state = JSON.parse(fs.readFileSync(path.join(home, 'activity', 's6.json'), 'utf8'));
  assert.deepEqual(state.taskHint, { taskId: TASK,
    taskRef: { system: 'repo', externalKey: `${path.basename(dir)}:docs/stories/f/001-x.md` } });
});

test('work blocks: a declaration stamps the open block, another task or a completion cuts it, a pause keeps the task', () => {
  let n = 0;
  const ctx = { sessionId: 's1', projectId: PROJECT, newId: (kind) => `${kind}-${++n}` };
  const OTHER = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff';
  let state = {};
  const out = [];
  for (const [name, at, taskId] of [['SessionStart', 0], ['UserPromptSubmit', 1], ['Declare', 2, TASK], ['Stop', 5],
    ['UserPromptSubmit', 8], ['Declare', 9, OTHER], ['Stop', 12], ['UserPromptSubmit', 40], ['Stop', 41],
    ['UserPromptSubmit', 43], ['Complete', 44], ['Stop', 45], ['SessionEnd', 46]]) {
    const step = applyEvent(state, { name, taskId }, T0 + at * MIN, ctx);
    state = step.state;
    out.push(...step.intervals.map((i) => [i.kind, (Date.parse(i.startedAt) - T0) / MIN, (Date.parse(i.endedAt) - T0) / MIN,
      i.blockId, i.declaredTaskId || null]));
  }
  const [b1, b2, b3, b4] = [...new Set(out.map((row) => row[3]))];
  assert.deepEqual(out, [
    // The first turn goes before the declaration; factory gives it the block's task.
    ['human', 0, 1, b1, null], ['agent', 1, 5, b1, TASK], ['human', 5, 8, b1, TASK],
    // Another task in the middle of a reply splits the reply.
    ['agent', 8, 9, b1, TASK], ['agent', 9, 12, b2, OTHER],
    // The first 15 minutes of a long gap stay in the block before the pause.
    ['human', 12, 27, b2, OTHER],
    // A pause opens a block that keeps the declared task.
    ['agent', 40, 41, b3, OTHER], ['human', 41, 43, b3, OTHER], ['agent', 43, 44, b3, OTHER],
    // A completed activity closes the block; the next one has no task.
    ['agent', 44, 45, b4, null], ['human', 45, 46, b4, null],
  ]);
  assert.equal(new Set([b1, b2, b3, b4]).size, 4);
  assert.equal(state.blockId, null);
});

test('a factory declare_work call stamps the block from its input alone; responses and commands never leave', t => {
  const { dir, home } = project(t);
  put(home, 'factory-token', 'fct_from_file\n');
  const base = { session_id: 's3', cwd: dir };
  runSync({ ...base, hook_event_name: 'UserPromptSubmit', prompt: 'SECRET PROMPT' }, home);
  runSync({ ...base, hook_event_name: 'PostToolUse', tool_name: 'mcp__factory__declare_work',
    tool_input: { activityId: TASK.toUpperCase(), note: 'SECRET INPUT' }, tool_response: 'SECRET RESPONSE' }, home);
  runSync({ ...base, hook_event_name: 'PostToolUse', tool_name: 'Bash',
    tool_input: { command: 'git commit -m "SECRET MESSAGE"' }, tool_response: 'SECRET OUTPUT' }, home);
  runSync({ ...base, hook_event_name: 'Stop' }, home);
  const [agent] = queued(home);
  assert.equal(agent.kind, 'agent');
  assert.equal(agent.declaredTaskId, TASK);
  assert.match(agent.blockId, /^[0-9a-f-]{36}$/);
  assert.ok(agent.declaredAt);
  for (const file of ['queue.jsonl', 's3.json']) {
    const raw = fs.readFileSync(path.join(home, 'activity', file), 'utf8');
    assert.equal(raw.includes('SECRET'), false, file);
  }
});

test('completing an activity through factory cuts the block; other factory calls and bad ids change nothing', () => {
  const ctx = { sessionId: 's', projectId: PROJECT, newId: (kind) => `${kind}-${Math.random()}` };
  const start = applyEvent({}, { name: 'SessionStart' }, T0, ctx).state;
  const declared = applyEvent(start, { name: 'Declare', taskId: TASK }, T0 + MIN, ctx).state;
  assert.equal(declared.blockId, start.blockId);
  assert.equal(declared.blockTaskId, TASK);
  const same = applyEvent(declared, { name: 'Declare', taskId: TASK }, T0 + 2 * MIN, ctx).state;
  assert.equal(same.blockId, start.blockId);
  const done = applyEvent(same, { name: 'Complete' }, T0 + 3 * MIN, ctx).state;
  assert.notEqual(done.blockId, start.blockId);
  assert.equal(done.blockTaskId, null);
});

test('a rebuild from transcripts sends no work block: factory joins it to the live one', () => {
  const ctx = { sessionId: 's', projectId: PROJECT, source: 'backfill', blocks: false, newId: (kind) => `${kind}-x` };
  let state = applyEvent({}, { name: 'SessionStart' }, T0, ctx).state;
  state = applyEvent(state, { name: 'Declare', taskId: TASK }, T0 + MIN, ctx).state;
  const [human] = applyEvent(state, { name: 'UserPromptSubmit' }, T0 + 2 * MIN, ctx).intervals;
  assert.equal(human.blockId, undefined);
  assert.equal(human.declaredTaskId, undefined);
  assert.equal(human.source, 'backfill');
});

test('a prompt made only of harness notices is told apart from one the person typed', () => {
  const { noticeKind } = require('../hooks/lib/notice-prompt');
  assert.equal(noticeKind('<task-notification>\n<task-id>b1</task-id>\n</task-notification>'), 'wait');
  assert.equal(noticeKind('<system-reminder>x</system-reminder>\n<side-sessions-event>done</side-sessions-event>'), 'wait');
  assert.equal(noticeKind('<ci-monitor-event>failed</ci-monitor-event>'), 'wait');
  assert.equal(noticeKind('<system-reminder>only a reminder</system-reminder>'), 'notice');
  // Anything the person wrote makes it theirs, notices around it or not.
  assert.equal(noticeKind('<system-reminder>x</system-reminder>\nhow is it going?'), null);
  assert.equal(noticeKind('what is a <task-notification>?'), null);
  assert.equal(noticeKind('se publicó?'), null);
  assert.equal(noticeKind(''), null);
  assert.equal(noticeKind(undefined), null);
});

// The release of 2026-12-04 (session 3b988171): the person asks once, the
// agent launches CI waits in the background and ends its turn, and each wait
// reports back 10 to 25 minutes later. Before, every wait came out as person
// time (its first 15 minutes) and the agent's turn after it as a typed prompt.
test('a wait on the session\'s own background work is agent time, never the person\'s', () => {
  let n = 0;
  const ctx = { sessionId: 'release', projectId: PROJECT, newId: () => `id-${++n}` };
  const prompt = { name: 'UserPromptSubmit' };
  const notice = { name: 'AgentTurn', waited: true };
  const stop = { name: 'Stop' };
  let state = {};
  const out = [];
  for (const [event, at] of [[{ name: 'SessionStart' }, 0], [prompt, 2], [stop, 8],
    [notice, 26], [stop, 28], [notice, 51], [stop, 52], [notice, 70], [stop, 73],
    // The person asks how it is going while a wait runs: that turn is theirs.
    [prompt, 80], [stop, 81], [notice, 95], [stop, 97],
    // A notice past two hours (a server stopped long after) is a pause.
    [notice, 240], [stop, 241],
    // A bare reminder opens an agent turn with nothing counted before it.
    [{ name: 'AgentTurn' }, 250], [stop, 251]]) {
    const step = applyEvent(state, event, T0 + at * MIN, ctx);
    state = step.state;
    out.push(...step.intervals.map((i) => [i.kind, (Date.parse(i.startedAt) - T0) / MIN, (Date.parse(i.endedAt) - T0) / MIN, i.blockId]));
  }
  assert.deepEqual(out.map(([kind, from, to]) => [kind, from, to]), [
    ['human', 0, 2], ['agent', 2, 8],
    ['agent', 8, 26], ['agent', 26, 28], ['agent', 28, 51], ['agent', 51, 52], ['agent', 52, 70], ['agent', 70, 73],
    ['human', 73, 80], ['agent', 80, 81], ['agent', 81, 95], ['agent', 95, 97],
    ['agent', 240, 241],
    ['agent', 250, 251],
  ]);
  const total = (kind) => out.filter((i) => i[0] === kind).reduce((s, i) => s + i[2] - i[1], 0);
  assert.equal(total('human'), 9);
  assert.equal(total('agent'), 90);
  // A credited wait keeps the work block; the pause past two hours opens a new one.
  assert.equal(new Set(out.slice(0, 12).map((i) => i[3])).size, 1);
  assert.notEqual(out[12][3], out[11][3]);
});

test('the hook turns a task notification into agent time, wait included, and never keeps its text', t => {
  const { dir, home } = project(t);
  put(home, 'factory-token', 'fct_from_file\n');
  const stoppedAt = Date.now() - 20 * MIN;
  seedState(home, 's3', { lastEventAt: stoppedAt, promptAt: null, blockId: 'b1' });
  runSync({ session_id: 's3', hook_event_name: 'UserPromptSubmit', cwd: dir,
    prompt: '<task-notification>\n<task-id>bSECRET</task-id>\n<summary>SECRET</summary>\n</task-notification>' }, home);
  const items = queued(home);
  assert.deepEqual(items.map((i) => i.kind), ['agent']);
  assert.equal(Date.parse(items[0].startedAt), stoppedAt);
  assert.equal(fs.readFileSync(path.join(home, 'activity', 'queue.jsonl'), 'utf8').includes('SECRET'), false);
  const state = JSON.parse(fs.readFileSync(path.join(home, 'activity', 's3.json'), 'utf8'));
  assert.ok(state.promptAt >= stoppedAt + 20 * MIN - MIN, 'the notice opens an agent turn');
  // A prompt the person typed after the same gap keeps its first 15 minutes as theirs.
  seedState(home, 's4', { lastEventAt: stoppedAt, promptAt: null, blockId: 'b1' });
  runSync({ session_id: 's4', hook_event_name: 'UserPromptSubmit', cwd: dir, prompt: 'how is it going?' }, home);
  const typed = queued(home).filter((i) => i.sessionId === 's4');
  assert.deepEqual(typed.map((i) => [i.kind, (Date.parse(i.endedAt) - Date.parse(i.startedAt)) / MIN]), [['human', 15]]);
});
