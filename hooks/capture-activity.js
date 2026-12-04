// Activity capture for factory mode (SessionStart, UserPromptSubmit, Stop,
// SessionEnd, PostToolUse on edits and on two factory MCP tools). Records
// WHEN the person and the agent were working — timestamps, session id, the
// work block, which work item was being edited and which factory activity
// the agent declared. Prompt content is never kept: a prompt is only tested
// in memory for being made of harness notices alone (hooks/lib/notice-prompt.js),
// which makes it a turn the person did not type. Otherwise only the hook's
// envelope fields (session_id, hook_event_name, cwd, tool_name,
// tool_input.file_path, the file headers of a Codex apply_patch, and from
// the factory tools tool_input.activityId, .action and .status). Tool
// responses and shell commands are never read. On Stop, the last answer of
// the turn is counted in memory from transcript_path and only its word count
// is kept (hooks/lib/response-words.js; CREW_READING_TIME=off turns it off),
// and the timestamps of the turn's records cut the agent's run at silences
// over 15 minutes (hooks/lib/turn-activity.js).
//
// Quiet by contract: the only output is a {"systemMessage"} the person sees
// when capture needs them (hooks/lib/factory-alerts.js), at session start or
// when a send meets a new problem. While time piles up on this machine
// waiting for a login (a rejected or expired token), the alert repeats on
// every prompt, reaches the agent too (as context, so it can offer to run
// the login) and raises one desktop notification (hooks/lib/desktop-notice.js).
// That alert is the only thing that ever enters the model's context, and any
// failure exits 0 without effect.
const fs = require("node:fs");
const { join, dirname, isAbsolute, resolve } = require("node:path");
const { randomUUID } = require("node:crypto");
const { loadConfig, configDir } = require("./lib/config");
const { captureToken, factoryApi } = require("./lib/factory");
const { applyEvent, taskHintFor } = require("./lib/activity-rules");
const { activityDir, enqueue, flush, readStatus } = require("./lib/activity-queue");
const { factoryAlert, agentHint } = require("./lib/factory-alerts");
const { noticeOnce, NOTICE_FILE } = require("./lib/desktop-notice");
const { sessionStatePath: statePath, readStateFile: readState, editedPaths } = require("./lib/capture-state");
const { lastAnswerWords } = require("./lib/response-words");
const { activeStretches } = require("./lib/turn-activity");
const { noticeKind } = require("./lib/notice-prompt");

const FLUSH_ON = new Set(["SessionStart", "Stop", "SessionEnd"]);
// Problems a send can discover; each is shown once, when it first appears.
const DISCOVERED = new Set(["rejected", "expired", "no-person"]);

const STALE_MS = 48 * 3600000;
const FACTORY_TOOL = /^mcp__.*factory.*__(declare_work|update_activity)$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Sessions that died without SessionEnd leave their state behind; only the
// per-session *.json files are pruned, never the queue or the status.
function pruneStaleSessions(now) {
  const dir = activityDir();
  const kept = new Set(["status.json", "held-owner.json", NOTICE_FILE]);
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !kept.has(f))) {
    try {
      const file = join(dir, name);
      if (now - fs.statSync(file).mtimeMs > STALE_MS) fs.rmSync(file, { force: true });
    } catch { /* another session got there first */ }
  }
}

function editHint(input) {
  const cwd = input.cwd || process.cwd();
  for (const file of editedPaths(input.tool_input)) {
    const abs = isAbsolute(file) ? file : resolve(cwd, file);
    const hint = taskHintFor(configDir(dirname(abs)) || configDir(cwd), abs, cwd);
    if (hint) return hint;
  }
  return null;
}

// The work event a factory tool call means, or null: declaring an activity,
// or completing one. Only the activity id and the completion fields are read.
function workEvent(input) {
  const match = String(input.tool_name || "").match(FACTORY_TOOL);
  const args = input.tool_input || {};
  if (!match) return null;
  if (match[1].toLowerCase() === "declare_work") {
    return UUID.test(String(args.activityId)) ? { name: "Declare", taskId: String(args.activityId).toLowerCase() } : null;
  }
  return args.action === "complete" || args.status === "done" ? { name: "Complete" } : null;
}

// A Stop carries what the transcript says about the turn that ends: the
// active stretches since the prompt and the word count of the last answer.
// Either one is left out when it cannot be read.
function stopEvent(input, promptAt, now) {
  const event = { name: "Stop", hint: null };
  const stretches = Number.isFinite(promptAt) ? activeStretches(input.transcript_path, promptAt, now) : null;
  if (stretches) event.stretches = stretches;
  const words = lastAnswerWords(input.transcript_path);
  if (words !== null) event.responseWords = words;
  return event;
}

// A prompt made only of harness notices is a turn the person did not type
// (AgentTurn); when a notice reports work the session was waiting on, the
// wait since the last Stop is the agent's too.
function promptEvent(input) {
  const kind = noticeKind(input.prompt);
  if (!kind) return { name: "UserPromptSubmit", hint: null };
  return kind === "wait" ? { name: "AgentTurn", hint: null, waited: true } : { name: "AgentTurn", hint: null };
}

function eventOf(input, prev, now) {
  const name = input.hook_event_name;
  if (name === "Stop") return stopEvent(input, prev.promptAt, now);
  if (name === "UserPromptSubmit") return promptEvent(input);
  if (name !== "PostToolUse") return { name, hint: null };
  return workEvent(input) || { name, hint: editHint(input) };
}

// The alert to show after this event, or null. A loud one also raises the
// desktop notification the first time it is seen.
function alertAfter(name, cfg, now, before) {
  const alert = factoryAlert(cfg, now);
  if (alert && alert.loud) noticeOnce(alert, activityDir());
  if (!alert || !alert.human) return null;
  if (name === "SessionStart" || (name === "UserPromptSubmit" && alert.loud)) return alert;
  return DISCOVERED.has(alert.key) && alert.key !== before ? alert : null;
}

const ALERT_ON = new Set([...FLUSH_ON, "UserPromptSubmit"]);

async function capture(input) {
  const name = input.hook_event_name;
  const sessionId = input.session_id;
  if (!name || !sessionId) return null;
  const cfg = loadConfig(input.cwd || process.cwd());
  const now = Date.now();
  const token = captureToken(cfg, now);
  if (!token) return name === "SessionStart" ? alertAfter(name, cfg, now, null) : null;
  const before = readStatus().problem;

  if (name === "SessionStart") pruneStaleSessions(now);
  const path = statePath(sessionId);
  const prev = readState(path);
  const event = eventOf(input, prev, now);
  const ctx = { sessionId, projectId: cfg.factory.projectId, newId: () => randomUUID() };
  const { state, intervals } = applyEvent(prev, event, now, ctx);
  enqueue(intervals);
  if (name === "SessionEnd") fs.rmSync(path, { force: true });
  else fs.writeFileSync(path, JSON.stringify(state));
  if (FLUSH_ON.has(name)) await flush(factoryApi(cfg), token, now);
  return ALERT_ON.has(name) ? alertAfter(name, cfg, now, before) : null;
}

// The person sees the alert; on a prompt, a loud one also reaches the agent.
function output(name, alert) {
  const out = { systemMessage: `crew · factory: ${alert.text}` };
  if (name === "UserPromptSubmit" && alert.loud) {
    out.hookSpecificOutput = { hookEventName: name, additionalContext: `crew · factory: ${alert.text}${agentHint(alert)}` };
  }
  return out;
}

async function main() {
  try {
    const input = JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
    const alert = await capture(input);
    if (alert) process.stdout.write(JSON.stringify(output(input.hook_event_name, alert)));
  } catch {
    // Fail open and silent: capture must never disturb the session.
  }
  process.exit(0);
}

if (require.main === module) main();
module.exports = { capture };
