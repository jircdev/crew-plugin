const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { sync } = require('../scripts/sync-antigravity');
const { build } = require('../scripts/package-plugin');

const root = path.resolve(__dirname, '..');

function fixture(t, config = { mode: 'team', quality: 'enforce' }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-agy-test-'));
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

function runAgyHook(eventName, input, env = {}) {
  const res = spawnSync(process.execPath, [path.join(root, 'hooks/antigravity-hook.js'), eventName], {
    input: JSON.stringify(input),
    encoding: 'utf8',
    cwd: root,
    env: { ...process.env, PLUGIN_ROOT: root, CLAUDE_PLUGIN_ROOT: '', ...env },
    windowsHide: true,
  });
  assert.equal(res.status, 0, res.stderr);
  return JSON.parse(res.stdout);
}

test('Antigravity manifest is synchronized with Claude manifest version', () => {
  const outputs = sync(true);
  assert.ok(outputs.has('.antigravity-plugin/plugin.json'));
  const claude = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
  const agy = JSON.parse(fs.readFileSync(path.join(root, '.antigravity-plugin/plugin.json'), 'utf8'));
  assert.equal(agy.version, claude.version);
  assert.equal(agy.name, claude.name);
});

test('root hooks.json follows Antigravity schema and points to antigravity-hook.js', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'hooks.json'), 'utf8'));
  assert.ok(Array.isArray(cfg['crew-session'].SessionStart));
  assert.ok(Array.isArray(cfg['crew-capture'].PreInvocation));
  assert.ok(Array.isArray(cfg['crew-capture'].PostToolUse));
  assert.ok(Array.isArray(cfg['crew-capture'].Stop));
  assert.ok(Array.isArray(cfg['crew-guards'].PreToolUse));
  const preMatcher = new RegExp(cfg['crew-guards'].PreToolUse[0].matcher);
  for (const tool of ['edit_file', 'write_file', 'run_command', 'call_mcp_tool']) {
    assert.ok(preMatcher.test(tool), tool);
  }
});

test('SessionStart injects baseline and Antigravity adapter via injectSteps', (t) => {
  const dir = fixture(t);
  const out = runAgyHook('SessionStart', { conversationId: 'conv-1', cwd: dir });
  const msg = out.injectSteps?.[0]?.systemMessage?.systemMessage || '';
  assert.ok(msg.includes('# Crew in Antigravity'));
  assert.ok(!msg.includes('# Crew in Codex'));
  assert.ok(msg.includes('setup marker'));
});

test('PreToolUse denies immutable work entries on write_file and edit_file', (t) => {
  const dir = fixture(t);
  const target = put(dir, 'docs/work/2026-12/2026-12-09-entry.md', 'history\n');

  const writeDeny = runAgyHook('PreToolUse', {
    cwd: dir,
    toolCall: { name: 'write_file', args: { Path: target, Content: 'tampered\n' } },
  });
  assert.equal(writeDeny.decision, 'deny');
  assert.ok(writeDeny.reason);

  const editDeny = runAgyHook('PreToolUse', {
    cwd: dir,
    toolCall: { name: 'edit_file', args: { Path: target, Target: 'history', Replacement: 'tampered' } },
  });
  assert.equal(editDeny.decision, 'deny');
});

test('PreToolUse denies --no-verify on run_command and passes clean edits without forcing allow', (t) => {
  const dir = fixture(t);
  const shellDeny = runAgyHook('PreToolUse', {
    cwd: dir,
    toolCall: { name: 'run_command', args: { CommandLine: 'git commit --no-verify -m "skip"' } },
  });
  assert.equal(shellDeny.decision, 'deny');

  const clean = runAgyHook('PreToolUse', {
    cwd: dir,
    toolCall: { name: 'write_file', args: { Path: path.join(dir, 'src/ok.js'), Content: 'const x = 1;\n' } },
  });
  assert.deepEqual(clean, {});
});

test('PreInvocation skips capture on continuation invocations and runs cleanly on turn start', (t) => {
  const dir = fixture(t);
  const skip = runAgyHook('PreInvocation', {
    conversationId: 'conv-2',
    cwd: dir,
    invocationNum: 2,
    lastUserInput: 'hello',
  });
  assert.deepEqual(skip, {});

  const first = runAgyHook('PreInvocation', {
    conversationId: 'conv-2',
    cwd: dir,
    invocationNum: 1,
    lastUserInput: 'hello',
  });
  assert.equal(typeof first, 'object');
});

test('PostToolUse and Stop fail open and return empty object for Antigravity', (t) => {
  const dir = fixture(t);
  const postEdit = runAgyHook('PostToolUse', {
    conversationId: 'conv-3',
    cwd: dir,
    toolCall: { name: 'edit_file', args: { Path: path.join(dir, 'docs/stories/001.md') } },
  });
  assert.deepEqual(postEdit, {});

  const postMcp = runAgyHook('PostToolUse', {
    conversationId: 'conv-3',
    cwd: dir,
    toolCall: {
      name: 'call_mcp_tool',
      args: { ServerName: 'factory', ToolName: 'declare_work', Arguments: { activityId: '00000000-0000-0000-0000-000000000001' } },
    },
  });
  assert.deepEqual(postMcp, {});

  const stop = runAgyHook('Stop', {
    conversationId: 'conv-3',
    cwd: dir,
    terminationReason: 'NO_TOOL_CALL',
  });
  assert.deepEqual(stop, {});
});

test('portable package includes Antigravity manifest, root hooks.json and adapter', (t) => {
  const dir = fixture(t);
  const packaged = build(path.join(dir, 'crew'));
  assert.ok(fs.existsSync(path.join(packaged, '.antigravity-plugin/plugin.json')));
  assert.ok(fs.existsSync(path.join(packaged, 'hooks.json')));
  assert.ok(fs.existsSync(path.join(packaged, 'hooks/antigravity-hook.js')));
  assert.ok(fs.existsSync(path.join(packaged, 'integrations/antigravity/README.md')));
});
