// The closure check: what a session leaves open, read from the files and git,
// never from the session being idle. Over the work items the session touched
// it lists milestones with Started and no Finished (the Total row included),
// items Delivered with no validation in their ## Changes, the files the
// session wrote that are not committed, and the question its last report left
// unanswered. Used by scripts/closure-check.js and hooks/guard-archive.js.
const { spawnSync } = require("node:child_process");
const { resolve, relative, isAbsolute } = require("node:path");
const { kindOfPath } = require("./standards");
const { itemState, readItem } = require("./work-state");
const { sessionTouch } = require("./session-touch");

const norm = (p) => resolve(p).replace(/\\/g, "/").toLowerCase();

function git(root, args) {
  const r = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true });
  return r.status === 0 ? r.stdout : null;
}

// Paths (relative to root) with changes not committed, untracked included.
function uncommittedFiles(root) {
  const out = git(root, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
  if (out === null) return null;
  const files = [];
  const recs = out.split("\0");
  for (let i = 0; i < recs.length; i++) {
    const rec = recs[i];
    if (rec.length < 4) continue;
    files.push(rec.slice(3));
    if (/^R|^C/.test(rec)) i++; // the source path of a rename follows
  }
  return files;
}

// { root, items, uncommitted, unattributed, question, questionChecked, touched }
// `files` and `transcript` say what the session touched; with neither, the
// work items with uncommitted changes stand in, and every uncommitted file is
// listed as unattributed.
function closureReport({ root, files = [], transcript = null }) {
  const touch = transcript ? sessionTouch(transcript) : null;
  const named = [...files, ...(touch ? touch.files : [])].map((f) => (isAbsolute(f) ? f : resolve(root, f)));
  const known = named.length > 0;
  const dirty = uncommittedFiles(root) || [];
  const dirtyAbs = dirty.map((f) => resolve(root, f));
  const touchedSet = new Set(named.map(norm));
  const workFiles = (known ? named : dirtyAbs).filter((f) => kindOfPath(f));
  const items = [];
  for (const file of [...new Map(workFiles.map((f) => [norm(f), f])).values()]) {
    const text = readItem(file);
    if (text === null) continue;
    const s = itemState(text);
    if (s.open.length || s.awaiting) items.push({ file: relative(root, file).replace(/\\/g, "/"), ...s });
  }
  const uncommitted = known ? dirty.filter((f) => touchedSet.has(norm(resolve(root, f)))) : dirty;
  return {
    root,
    touched: known ? named.length : null,
    items,
    uncommitted,
    unattributed: !known,
    question: touch ? touch.question : null,
    questionChecked: !!touch,
  };
}

const clean = (r) => !r.items.length && !r.uncommitted.length && !r.question;

const WORDS = {
  en: { pending: "Pending", none: "none", open: "open milestone", awaiting: "delivered, awaiting validation", dirty: "uncommitted", question: "unanswered question" },
  es: { pending: "Pendiente", none: "ninguno", open: "hito abierto", awaiting: "entregado, falta la validación", dirty: "sin commit", question: "pregunta sin responder" },
};

// Every pending item as one short phrase, in the order a person resolves them.
function pendingItems(r, lang = "en") {
  const w = WORDS[lang] || WORDS.en;
  const out = [];
  for (const it of r.items) {
    for (const o of it.open) out.push(`${w.open} ${it.file} → ${o.milestone} (${o.started})`);
    if (it.awaiting) out.push(`${it.file}: ${w.awaiting} (${it.status})`);
  }
  for (const f of r.uncommitted) out.push(`${f}: ${w.dirty}`);
  if (r.question) out.push(`${w.question}: «${r.question}»`);
  return out;
}

// The line every closing report ends with.
function pendingLine(r, lang = "en") {
  const w = WORDS[lang] || WORDS.en;
  const items = pendingItems(r, lang);
  return `${w.pending}: ${items.length ? items.join("; ") : w.none}`;
}

module.exports = { closureReport, uncommittedFiles, pendingItems, pendingLine, clean };
