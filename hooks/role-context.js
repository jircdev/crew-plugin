// SubagentStart hook: give a crew role the rules every role shares. They live
// in one file (standards/role-context.md) instead of a copy inside each role,
// because the session baseline never reaches a subagent.
//
// The matcher in hooks.json already limits it to crew roles; the check here
// keeps other agents untouched if a host ignores the matcher.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const root = process.env.PLUGIN_ROOT || process.env.CLAUDE_PLUGIN_ROOT || join(__dirname, "..");
try {
  const event = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
  if (/^crew:/.test(event.agent_type || "")) {
    const additionalContext = `${readFileSync(join(root, "standards", "role-context.md"), "utf8")}\nCrew plugin root: ${root}\n`;
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SubagentStart", additionalContext } }));
  }
} catch {
  // A role without the shared rules still works; never break its start.
}
