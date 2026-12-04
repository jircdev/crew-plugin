// PreToolUse on a host's session-archive tool (the desktop app's
// archive_session). A session is archived only after the closure check ran on
// it and found nothing open, or the person decided on what it found. A
// session being idle is never evidence that its work is closed.
//
// For "self" the guard runs the check itself, over this session's transcript
// and repository, and lets a clean session go. For another session it asks
// for the check's receipt (scripts/closure-check.js --session <id>), since a
// hook cannot see that session's files. Anything unexpected fails open.
const { readFileSync } = require("node:fs");
const { join, resolve } = require("node:path");
const { findRoot } = require("./lib/ceilings");
const { closureReport, pendingItems, clean } = require("./lib/closure");
const { archivable, writeReceipt } = require("./lib/closure-receipt");

const ARCHIVE = /(^|__)archive_session$/;
const SCRIPT = join(process.env.CLAUDE_PLUGIN_ROOT || resolve(__dirname, ".."), "scripts", "closure-check.js");

function deny(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
  }));
  process.exit(0);
}

const howToDecide = (id) =>
  `Show the person this list with each item's title, ask what to do with each, and archive only after they decide: ` +
  `record their answer with \`node "${SCRIPT}" --session ${id} --decided "<their words>"\` (plus the same --root/--files/--transcript), then archive again. ` +
  `Your report ends with a \`Pendiente:\` (or \`Pending:\`) line taken from the files.`;

try {
  const input = JSON.parse(readFileSync(0, "utf8").trimStart()); // trimStart drops a BOM too
  if (!ARCHIVE.test(input.tool_name || "")) process.exit(0);
  const target = String((input.tool_input && input.tool_input.session_id) || "").trim();
  if (!target) process.exit(0);
  const self = target === "self";
  const id = self ? input.session_id || "self" : target;
  if (archivable(id)) process.exit(0);

  if (self && input.transcript_path) {
    const root = findRoot(input.cwd || process.cwd()) || input.cwd || process.cwd();
    const report = closureReport({ root, transcript: input.transcript_path });
    if (clean(report)) {
      writeReceipt(id, { root, clean: true, pending: [], decided: null });
      process.exit(0);
    }
    deny(`Not archived: this session leaves work open (closure check over its transcript and ${root}):\n` +
      pendingItems(report).map((p) => `- ${p}`).join("\n") + "\n" + howToDecide(id));
  }

  deny(`Not archived yet: session ${target} has no closure check from the last 12 hours. Being idle says nothing about its work. ` +
    `Run \`node "${SCRIPT}" --root <its repository> --files <the work items and files it wrote> --session ${target} --lang es\` ` +
    `(its conversation, via list_events, says which files it touched; pass --transcript <its .jsonl> when you have it, which also finds its last unanswered question). ` +
    `When the check is clean, archive again. When it lists open work: ` + howToDecide(target));
} catch {
  // Fail open: a guard bug must never block legitimate work.
}
process.exit(0);
