#!/usr/bin/env node
// The closure check, run before a session is reported closed or archived.
// A session being idle is never evidence that its work is closed: this reads
// the files and git instead.
//
//   node closure-check.js [--root <repo>] [--files a.md,b.md] [--transcript <session.jsonl>]
//                         [--session <id>] [--decided "<the person's words>"] [--lang es|en] [--json]
//
// --files and --transcript say what the session touched (the transcript also
// gives its last unanswered question). With neither, the work items with
// uncommitted changes stand in and every uncommitted file is listed.
// --session writes the receipt the archive guard reads; --decided records
// the person's decision on what was found, which lets the archive go ahead.
// Exit 0 when nothing is open or a decision was recorded, 1 otherwise.
const { resolve } = require("node:path");
const { closureReport, pendingItems, pendingLine, clean } = require("../hooks/lib/closure");
const { writeReceipt } = require("../hooks/lib/closure-receipt");

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([a-z]+)$/);
    if (!m) continue;
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[m[1]] = true;
    else { out[m[1]] = next; i++; }
  }
  return out;
}

const HEAD = {
  en: { title: "Closure check", none: "Nothing open: the session can be reported closed.", open: "Open work — the session stays open until the person decides:", unattributed: "(no list of touched files: every uncommitted file in the repository is listed)", noTranscript: "Last question: not checked (no transcript given)." },
  es: { title: "Chequeo de cierre", none: "Nada abierto: la sesión puede informarse cerrada.", open: "Trabajo abierto — la sesión sigue abierta hasta que la persona decida:", unattributed: "(sin lista de archivos tocados: se listan todos los archivos sin commit del repositorio)", noTranscript: "Última pregunta: sin revisar (no se pasó el transcript)." },
};

function main() {
  const a = args(process.argv.slice(2));
  const lang = a.lang === "es" ? "es" : "en";
  const h = HEAD[lang];
  const root = resolve(typeof a.root === "string" ? a.root : process.cwd());
  const files = typeof a.files === "string" ? a.files.split(",").map((f) => f.trim()).filter(Boolean) : [];
  const report = closureReport({ root, files, transcript: typeof a.transcript === "string" ? a.transcript : null });
  const isClean = clean(report);
  const decided = typeof a.decided === "string" ? a.decided.trim() : "";
  if (typeof a.session === "string") {
    writeReceipt(a.session, { root, clean: isClean, pending: pendingItems(report, lang), decided: decided || null });
  }
  if (a.json) {
    process.stdout.write(JSON.stringify({ ...report, clean: isClean, pending: pendingLine(report, lang) }, null, 2) + "\n");
  } else {
    const lines = [`${h.title} — ${root}`];
    if (isClean) lines.push(h.none);
    else {
      lines.push(h.open);
      if (report.unattributed && report.uncommitted.length) lines.push(h.unattributed);
      for (const item of pendingItems(report, lang)) lines.push(`- ${item}`);
    }
    if (!report.questionChecked) lines.push(h.noTranscript);
    lines.push("", pendingLine(report, lang));
    process.stdout.write(lines.join("\n") + "\n");
  }
  process.exit(isClean || decided ? 0 : 1);
}

main();
