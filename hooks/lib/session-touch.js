// What a session did, read from its local transcript (.jsonl): the files it
// wrote and the question its last report left to the person. Read on demand
// by the closure check; nothing is kept.
const { readFileSync } = require("node:fs");

const WRITERS = /^(Write|Edit|MultiEdit|NotebookEdit|apply_patch)$/;

function entries(path) {
  try {
    return readFileSync(path, "utf8").split("\n").filter(Boolean).map((l) => {
      try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);
  } catch {
    return null;
  }
}

const partsOf = (e) => {
  const c = e && e.message && e.message.content;
  return Array.isArray(c) ? c : typeof c === "string" ? [{ type: "text", text: c }] : [];
};

// A prompt the person typed: a user entry with text, not a tool result and
// not a harness notice.
function typedPrompt(e) {
  if (!e || e.type !== "user" || e.isMeta) return false;
  return partsOf(e).some((p) => p.type === "text" && p.text && !/^\s*<(system-reminder|command-|local-command|task-notification)/.test(p.text));
}

// The question of a report: an explicit ask (a wrap-up box), or the last line
// of its text that ends in a question mark.
function questionOf(parts) {
  for (const p of parts) {
    if (p.type === "tool_use" && /wrap_up$/.test(p.name || "") && p.input && p.input.ask) return String(p.input.ask);
  }
  const text = parts.filter((p) => p.type === "text").map((p) => p.text).join("\n");
  const asked = text.split("\n").map((l) => l.trim()).filter((l) => /\?\s*\**\s*$/.test(l));
  return asked.length ? asked[asked.length - 1] : null;
}

// { files, question } or null when the transcript cannot be read. `question`
// is the last one asked after the person's last prompt, or null: a prompt
// typed after it answers it.
function sessionTouch(path) {
  const all = entries(path);
  if (!all) return null;
  const files = new Set();
  let question = null;
  for (const e of all) {
    if (typedPrompt(e)) { question = null; continue; }
    if (e.type !== "assistant") continue;
    const parts = partsOf(e);
    for (const p of parts) {
      if (p.type !== "tool_use" || !WRITERS.test(p.name || "")) continue;
      const f = p.input && (p.input.file_path || p.input.notebook_path || p.input.path);
      if (f) files.add(String(f));
    }
    const q = questionOf(parts);
    if (q) question = q;
  }
  return { files: [...files], question };
}

module.exports = { sessionTouch, questionOf };
