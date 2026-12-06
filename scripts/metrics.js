#!/usr/bin/env node
// Estimation metrics consumer (M2). Scans docs/stories/** and
// docs/requirements/** for Closed items, parses each estimation table and
// reports per-item and aggregate timing metrics. Pure Node, no dependencies.
// In factory mode (crew.json `factory`) it reports factory's backlog instead.
//
// Usage: node metrics.js [YYYY-MM] [--csv]
//   YYYY-MM  only items closed in that month
//   --csv    also write docs/work/metrics.csv
// Items carrying the optional `Size:` header are also grouped by size, with the
// average estimate deviation per size: the evidence that sizing holds.
// `metrics.js catalog` reports catalog usage instead (scripts/catalog-usage.js).
const { readFileSync, readdirSync, writeFileSync, existsSync, statSync } = require("node:fs");
const { execSync } = require("node:child_process");
const { join, relative, dirname, sep } = require("node:path");
const { loadConfig } = require("../hooks/lib/config");
const { factoryMode } = require("../hooks/lib/factory");
const { estimationTable, hours } = require("../hooks/lib/estimation");

const args = process.argv.slice(2);
if (args[0] === "catalog") process.exit(require("./catalog-usage").main(args.slice(1)));
if (args[0] === "learning") process.exit(require("./learning").main(args.slice(1)));
const csv = args.includes("--csv");
const period = args.find((a) => /^\d{4}-\d{2}$/.test(a)) || null;

function git(cmd, cwd) {
  try {
    return execSync(`git ${cmd}`, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
}

const root = git("rev-parse --show-toplevel", process.cwd()) || process.cwd();


function mdFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return mdFiles(p);
    return e.isFile() && /\.md$/i.test(e.name) && !/^readme\.md$/i.test(e.name) ? [p] : [];
  });
}

function parseStamp(cell) {
  const m = (cell || "").match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s*(Z|[+-]\d{2}(?::?\d{2})?)$/);
  if (!m) return null;
  let tz = m[3];
  if (/^[+-]\d{2}$/.test(tz)) tz += ":00";
  else if (/^[+-]\d{4}$/.test(tz)) tz = `${tz.slice(0, 3)}:${tz.slice(3)}`;
  const t = Date.parse(`${m[1]}T${m[2]}:00${tz}`);
  return Number.isNaN(t) ? null : t;
}

function analyze(file) {
  const content = readFileSync(file, "utf8");
  if (!/\*\*(Status|Estado):\*\*\s*(Closed|Cerrad[oa])\b/i.test(content.slice(0, 600))) return null;
  const table = estimationTable(content);
  if (!table) return null;
  // On a two-model table the person's actual hours are contrasted with the
  // person hours of the agentic model; the figure without AI is reported apart.
  let est = 0, actual = 0, estAi = null, actualAi = null, withoutAi = null, first = null, last = null;
  for (const r of table.rows) {
    if (r.cells.length < 5) continue;
    // The Total row sums the milestones; counting it would double every figure.
    if (r.total) continue;
    est += hours(table.twoModels ? r.estPerson : r.est) || 0;
    if (table.twoModels && hours(r.est) !== null) withoutAi = (withoutAi || 0) + hours(r.est);
    actual += hours(r.actual) || 0;
    // AI figures count only where written: "—" (not measured) adds nothing.
    if (hours(r.estAi) !== null) estAi = (estAi || 0) + hours(r.estAi);
    if (hours(r.actualAi) !== null) actualAi = (actualAi || 0) + hours(r.actualAi);
    const s = parseStamp(r.started), f = parseStamp(r.finished);
    if (s !== null && (first === null || s < first)) first = s;
    if (f !== null && (last === null || f > last)) last = f;
  }
  if (first === null || last === null) return null;
  const rel = relative(root, file).split(sep).join("/");
  const created = git(`log --follow --diff-filter=A --format=%aI -- "${rel}"`, root).split("\n").pop()
    || new Date(statSync(file).birthtime).toISOString();
  const size = ((content.slice(0, 800).match(/\*\*Size:\*\*\s*(trivial|small|standard|large)\b/i) || [])[1] || "unsized").toLowerCase();
  return {
    item: rel,
    folder: dirname(rel),
    size,
    month: new Date(last).toISOString().slice(0, 7),
    leadDays: Math.max(0, (last - Date.parse(created)) / 86400000),
    execHours: (last - first) / 3600000,
    est, actual, estAi, actualAi, withoutAi,
    deviation: est > 0 ? ((actual - est) / est) * 100 : null,
    // Calibrates the AI estimate only where both sides exist.
    aiDeviation: estAi > 0 && actualAi !== null ? ((actualAi - estAi) / estAi) * 100 : null,
  };
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

function markdownReport() {
  const files = [...mdFiles(join(root, "docs", "stories")), ...mdFiles(join(root, "docs", "requirements"))];
  let items = files.map(analyze).filter(Boolean);
  if (period) items = items.filter((i) => i.month === period);

  if (!items.length) {
    console.log(period ? `No closed items with estimation data for ${period}.` : "No closed items with estimation data found.");
    return;
  }

  const n = (x, d = 1) => (x === null ? "—" : x.toFixed(d));
  console.log(`Closed items${period ? ` (${period})` : ""}: ${items.length}\n`);
  // The AI columns appear only once some item carries an AI estimate or actual:
  // a project on the legacy table sees the report it always saw.
  const ai = items.some((i) => i.estAi !== null || i.actualAi !== null);
  // The figure without AI appears only once some item estimates the two models.
  const two = items.some((i) => i.withoutAi !== null);
  const pct = (x) => (x === null ? "—" : n(x, 0) + "%");
  console.log(`| Item | Lead (days) | Exec (h) | Est (h) | Actual (h) | Deviation |${ai ? " Est AI (h) | Actual AI (h) | AI deviation |" : ""}${two ? " Without AI (h) |" : ""}`);
  console.log(`|---|---|---|---|---|---|${ai ? "---|---|---|" : ""}${two ? "---|" : ""}`);
  for (const i of items.sort((a, b) => a.month.localeCompare(b.month))) {
    const aiCells = (ai ? ` ${n(i.estAi)} | ${n(i.actualAi)} | ${pct(i.aiDeviation)} |` : "") + (two ? ` ${n(i.withoutAi)} |` : "");
    console.log(`| ${i.item} | ${n(i.leadDays)} | ${n(i.execHours)} | ${n(i.est)} | ${n(i.actual)} | ${pct(i.deviation)} |${aiCells}`);
  }

  const exec = items.map((i) => i.execHours).sort((a, b) => a - b);
  const devs = items.filter((i) => i.deviation !== null).map((i) => i.deviation);
  const aiDevs = items.filter((i) => i.aiDeviation !== null).map((i) => i.aiDeviation);
  console.log(`\nExecution time: median ${n(percentile(exec, 50))}h · p90 ${n(percentile(exec, 90))}h`);
  if (devs.length) console.log(`Estimate deviation: avg ${n(devs.reduce((a, b) => a + b, 0) / devs.length, 0)}%`);
  if (aiDevs.length) console.log(`AI estimate deviation: avg ${n(aiDevs.reduce((a, b) => a + b, 0) / aiDevs.length, 0)}% (${aiDevs.length} of ${items.length} items carry both AI figures)`);

  for (const key of ["folder", "month", "size"]) {
    const groups = new Map();
    for (const i of items) (groups.get(i[key]) || groups.set(i[key], []).get(i[key])).push(i);
    console.log(`\nBy ${key}:`);
    for (const [g, list] of [...groups].sort()) {
      const ex = list.map((i) => i.execHours).sort((a, b) => a - b);
      const dv = list.filter((i) => i.deviation !== null).map((i) => i.deviation);
      const avg = dv.length ? ` · avg deviation ${n(dv.reduce((a, b) => a + b, 0) / dv.length, 0)}%` : "";
      console.log(`  ${g}: ${list.length} items · median exec ${n(percentile(ex, 50))}h · est ${n(list.reduce((a, i) => a + i.est, 0))}h → actual ${n(list.reduce((a, i) => a + i.actual, 0))}h${key === "size" ? avg : ""}`);
    }
  }

  if (csv) {
    const out = join(root, "docs", "work", "metrics.csv");
    const lines = ["item,folder,month,size,lead_days,exec_hours,est_hours,actual_hours,deviation_pct,est_ai_hours,actual_ai_hours,ai_deviation_pct,est_without_ai_hours"];
    const opt = (x, d) => (x === null ? "" : n(x, d));
    for (const i of items) {
      lines.push([i.item, i.folder, i.month, i.size, n(i.leadDays, 2), n(i.execHours, 2), n(i.est, 2), n(i.actual, 2), opt(i.deviation, 1), opt(i.estAi, 2), opt(i.actualAi, 2), opt(i.aiDeviation, 1), opt(i.withoutAi, 2)].join(","));
    }
    writeFileSync(out, lines.join("\n") + "\n");
    console.log(`\nCSV written: ${relative(process.cwd(), out)}`);
  }
}

// Factory mode: tasks, estimates and time live in factory, so the markdown
// tables are not the source. When factory cannot answer, the local report
// runs instead, after a one-line notice.
const config = loadConfig(root);
if (factoryMode(config)) {
  require("./metrics-factory").factoryReport(config, args).then((outcome) => {
    if (outcome === "fallback") markdownReport();
  });
} else {
  markdownReport();
}
