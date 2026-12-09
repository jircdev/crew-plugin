#!/usr/bin/env node
// Antigravity transport adapter for Crew hooks. Policy and Factory capture
// remain in the canonical Claude-compatible hook scripts under hooks/.
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = process.env.PLUGIN_ROOT ? resolve(process.env.PLUGIN_ROOT) : resolve(__dirname, '..');
const EDIT_GUARDS = ['guard-immutable', 'guard-estimation', 'guard-timestamps',
  'guard-code-quality', 'guard-shape', 'guard-policy', 'nudge-reach'];
const SHELL_GUARDS = ['guard-shell', 'guard-production'];
const MCP_GUARDS = ['nudge-offrepo-plan', 'guard-production'];

function runScript(relPath, payload, cwd, extraEnv = {}, args = []) {
  const res = spawnSync(process.execPath, [join(ROOT, relPath), ...args], {
    input: payload === null ? '' : JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 12000,
    cwd: cwd || process.cwd(),
    env: { ...process.env, PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_ROOT: ROOT, CREW_HOST: 'antigravity', ...extraEnv },
    windowsHide: true,
  });
  return res;
}

function parseJson(text) {
  if (!text || !text.trim()) return null;
  try { return JSON.parse(text); } catch { return null; }
}

function resolveCwd(input) {
  return input.cwd || (Array.isArray(input.workspacePaths) && input.workspacePaths[0]) || process.cwd();
}

function injectMessage(text) {
  return text ? { injectSteps: [{ systemMessage: { systemMessage: text } }] } : {};
}

function handleSessionStart(input) {
  const cwd = resolveCwd(input);
  const parts = [];
  const start = runScript('hooks/session-start.js', { cwd }, cwd);
  if (start.status === 0 && start.stdout.trim()) parts.push(start.stdout.trim());

  const cap = runScript('hooks/capture-activity.js', {
    hook_event_name: 'SessionStart',
    session_id: input.conversationId,
    cwd,
  }, cwd);
  const capOut = parseJson(cap.stdout);
  if (capOut?.systemMessage) parts.push(capOut.systemMessage);

  runScript('scripts/sync-requirements.js', null, cwd, {}, ['--session']);
  return injectMessage(parts.join('\n\n'));
}

function handlePreInvocation(input) {
  // PreInvocation fires before every model call; only treat the first call of
  // a user turn as UserPromptSubmit so human/AI intervals stay accurate.
  if (Number.isInteger(input.invocationNum) && input.invocationNum > 1) return {};
  const cwd = resolveCwd(input);
  const payload = {
    hook_event_name: 'UserPromptSubmit',
    session_id: input.conversationId,
    cwd,
    prompt: typeof input.lastUserInput === 'string' ? input.lastUserInput : '',
  };
  const cap = runScript('hooks/capture-activity.js', payload, cwd);
  runScript('hooks/record-usage.js', payload, cwd);
  const capOut = parseJson(cap.stdout);
  const msg = capOut?.hookSpecificOutput?.additionalContext || capOut?.systemMessage;
  return injectMessage(msg || '');
}

function translateToolCalls(toolCall) {
  const name = String(toolCall?.name || '');
  const args = toolCall?.args || {};
  if (name === 'write_file' && args.Path) {
    return {
      guards: EDIT_GUARDS,
      inputs: [{ tool_name: 'Write', tool_input: { file_path: args.Path, content: String(args.Content ?? '') } }],
    };
  }
  if (name === 'edit_file' && args.Path) {
    const edits = Array.isArray(args.Edits) && args.Edits.length
      ? args.Edits.map((e) => ({ file_path: args.Path, old_string: String(e.Target ?? ''), new_string: String(e.Replacement ?? '') }))
      : [{ file_path: args.Path, old_string: String(args.Target ?? ''), new_string: String(args.Replacement ?? '') }];
    return { guards: EDIT_GUARDS, inputs: edits.map((tool_input) => ({ tool_name: 'Edit', tool_input })) };
  }
  if (name === 'run_command' && args.CommandLine) {
    return {
      guards: SHELL_GUARDS,
      inputs: [{ tool_name: 'Bash', tool_input: { command: String(args.CommandLine) } }],
    };
  }
  if (name === 'call_mcp_tool' && args.ServerName && args.ToolName) {
    return {
      guards: MCP_GUARDS,
      inputs: [{ tool_name: `mcp__${args.ServerName}__${args.ToolName}`, tool_input: args.Arguments || {} }],
    };
  }
  return null;
}

function handlePreToolUse(input) {
  const translated = translateToolCalls(input.toolCall);
  if (!translated) return {};
  const cwd = resolveCwd(input);
  for (const call of translated.inputs) {
    for (const guard of translated.guards) {
      const res = runScript(`hooks/${guard}.js`, { ...call, cwd, hook_event_name: 'PreToolUse' }, cwd);
      const out = parseJson(res.stdout);
      const decision = out?.hookSpecificOutput;
      if (decision?.permissionDecision === 'deny') {
        return { decision: 'deny', reason: decision.permissionDecisionReason || `Blocked by ${guard}.` };
      }
    }
  }
  return {};
}

function handlePostToolUse(input) {
  const cwd = resolveCwd(input);
  const name = String(input.toolCall?.name || '');
  const args = input.toolCall?.args || {};
  if ((name === 'edit_file' || name === 'write_file') && args.Path) {
    const payload = {
      hook_event_name: 'PostToolUse',
      session_id: input.conversationId,
      cwd,
      tool_name: name === 'write_file' ? 'Write' : 'Edit',
      tool_input: { file_path: args.Path },
    };
    runScript('hooks/capture-activity.js', payload, cwd);
    runScript('hooks/nudge-declare.js', payload, cwd);
  } else if (name === 'call_mcp_tool' && args.ServerName && args.ToolName) {
    if (/factory/i.test(String(args.ServerName)) && /^(declare_work|update_activity)$/i.test(String(args.ToolName))) {
      runScript('hooks/capture-activity.js', {
        hook_event_name: 'PostToolUse',
        session_id: input.conversationId,
        cwd,
        tool_name: `mcp__${args.ServerName}__${args.ToolName}`,
        tool_input: args.Arguments || {},
      }, cwd);
    }
  }
  return {};
}

function handleStop(input) {
  const cwd = resolveCwd(input);
  runScript('hooks/capture-activity.js', {
    hook_event_name: 'Stop',
    session_id: input.conversationId,
    cwd,
    transcript_path: input.transcriptPath || null,
  }, cwd);
  return {};
}

function dispatch(eventName, input) {
  const ev = eventName || input.hookEventName;
  if (ev === 'SessionStart') return handleSessionStart(input);
  if (ev === 'PreInvocation') return handlePreInvocation(input);
  if (ev === 'PreToolUse') return handlePreToolUse(input);
  if (ev === 'PostToolUse') return handlePostToolUse(input);
  if (ev === 'Stop') return handleStop(input);
  return {};
}

if (require.main === module) {
  let out = {};
  try {
    const raw = readFileSync(0, 'utf8').replace(/^\uFEFF/, '');
    const input = raw.trim() ? JSON.parse(raw) : {};
    out = dispatch(process.argv[2], input);
  } catch {
    out = {};
  }
  process.stdout.write(JSON.stringify(out));
}

module.exports = { dispatch, translateToolCalls };
