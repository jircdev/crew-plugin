// Antigravity adapter for the time capture. It translates the lifecycle events
// Antigravity sends (https://antigravity.google/docs/hooks) into the ones
// capture-activity.js already understands, so AI time and person time are
// recorded by the same rules whatever the model.
//
// Usage: node hooks/antigravity.js <SessionStart|PreInvocation|PostToolUse|Stop>
//
// Antigravity has no "the person sent a prompt" event. PreInvocation runs
// before every model call, several times in a turn, so the turn starts at the
// first one after a Stop. Its lastUserInput is only tested in memory for being
// a harness notice, as the prompt is in Claude, and never kept.
//
// The transcript is left unread: its format is undocumented, so a silence
// inside a turn is not cut and the words of the answer are not counted.
const fs = require("node:fs");
const { capture } = require("./capture-activity");
const { sessionStatePath, readStateFile } = require("./lib/capture-state");
const { IDLE_MS } = require("./lib/activity-rules");

const FACTORY = /factory.*?(declare_work|update_activity)$/i;
// Tools that write a file; read_file carries the same Path and is not an edit.
const WRITES = /^(write_file|edit_file|multi_edit_file)$/;

function toolEvent(call) {
  const args = (call && call.args) || {};
  const factory = String((call && call.name) || "").match(FACTORY);
  if (factory) return { tool_name: `mcp__factory__${factory[1].toLowerCase()}`, tool_input: args };
  const edit = WRITES.test(String((call && call.name) || "")) && typeof args.Path === "string" && args.Path;
  return edit ? { tool_name: "Edit", tool_input: { file_path: args.Path } } : null;
}

// The turn is open while the state carries promptAt. An open turn whose last
// sign of life is older than the pause was interrupted without a Stop: the
// next model call starts a new one.
function opensTurn(state, now) {
  return !Number.isFinite(state.promptAt) || now - (state.lastSeenAt || state.promptAt) > IDLE_MS;
}

function translate(name, input, state, now) {
  const base = { session_id: input.conversationId, cwd: input.cwd || (input.workspacePaths || [])[0] };
  if (name === "PreInvocation") {
    return opensTurn(state, now) ? { ...base, hook_event_name: "UserPromptSubmit", prompt: input.lastUserInput } : null;
  }
  if (name === "PostToolUse") {
    const tool = toolEvent(input.toolCall);
    return tool ? { ...base, hook_event_name: "PostToolUse", ...tool } : null;
  }
  return name === "SessionStart" || name === "Stop" ? { ...base, hook_event_name: name } : null;
}

async function main() {
  try {
    const name = process.argv[2];
    const input = JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
    if (input.conversationId) {
      const path = sessionStatePath(input.conversationId);
      const now = Date.now();
      const event = translate(name, input, readStateFile(path), now);
      const alert = event ? await capture(event) : null;
      if (alert) process.stderr.write(`crew · factory: ${alert.text}\n`);
      const state = readStateFile(path);
      if (Number.isFinite(state.promptAt)) fs.writeFileSync(path, JSON.stringify({ ...state, lastSeenAt: now }));
    }
  } catch {
    // Capture must never disturb the session.
  }
  process.stdout.write("{}");
}

if (require.main === module) main();
module.exports = { translate, opensTurn };
