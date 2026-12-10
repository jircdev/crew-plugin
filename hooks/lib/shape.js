// Shape check of a work item against its effective standard (lib/standards).
// Returns human-readable problems; an empty list means the item conforms.
// Content checks only — whether a problem blocks, warns or stays silent is the
// caller's decision (guard-shape.js applies crew.json policy).
const { sections, firstTable, TOTAL_ROW, retiredShape, same } = require("./standards");

function headerFields(content) {
  const head = content.split(/^##\s/m)[0];
  return [...head.matchAll(/^\s*-\s+\*\*([^:*]+):\*\*/gm)].map((m) => m[1].trim());
}

const sameColumns = (a, b) => a.length === b.length && a.every((c, i) => same(c, b[i]));

// The current columns, as the messages print them.
const TWO_MODELS = "Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes";

// How to move a table on a retired shape (retired in 1.10.0) to the current one.
function retiredHint(columns) {
  const shape = retiredShape(columns);
  if (shape === "single-model") {
    return " — the single-model table of 1.8, retired in 1.10.0: Est. hours becomes Est. without AI, Est. AI hours becomes " +
      "Est. agentic: AI, and the Human review row goes away, its hours moving to Est. agentic: person of the task they review";
  }
  if (shape === "legacy") {
    return " — the table without AI columns, retired in 1.10.0: Est. hours becomes Est. without AI, and each milestone " +
      "gains Est. agentic: AI, Est. agentic: person and Actual AI hours";
  }
  return "";
}

function tableProblems(name, body, expected, total) {
  const out = [];
  const table = firstTable(body);
  if (!table) return [`section "${name}" has no table (expected columns: ${expected.join(" | ")})`];
  const got = table.columns;
  if (!sameColumns(got, expected)) {
    const hint = /^estimation$/i.test(name) ? retiredHint(got) : "";
    out.push(`table "${name}" has columns ${got.join(" | ")}; the standard is ${expected.join(" | ")}${hint}`);
  }
  if (total && /^estimation$/i.test(name)) {
    const filled = table.rows.filter((r) => (r[0] || "").replace(/[\s*-]/g, "") !== "");
    const hasTotal = filled.some((r) => TOTAL_ROW.test(r[0] || ""));
    if (filled.length && !hasTotal) out.push(`table "${name}" has no **Total** row`);
  }
  return out;
}

function problems(content, std) {
  if (!content || !std) return [];
  const text = content.replace(/\r\n/g, "\n");
  const out = [];
  const fields = headerFields(text);
  for (const field of std.header) {
    if (!fields.some((f) => same(f, field))) out.push(`header field "${field}" is missing`);
  }
  const present = sections(text);
  for (const name of std.sections) {
    if (!present.some((s) => same(s.name, name))) out.push(`section "## ${name}" is missing`);
  }
  for (const [name, columns] of Object.entries(std.tables)) {
    const s = present.find((x) => same(x.name, name));
    if (s) out.push(...tableProblems(s.name, s.body, columns, std.total));
  }
  for (const [pattern, columns] of Object.entries(std.optionalTables)) {
    const s = present.find((x) => new RegExp(`^(${pattern})$`, "i").test(x.name));
    if (s) out.push(...tableProblems(s.name, s.body, columns, std.total));
  }
  return out;
}

module.exports = { problems, headerFields, TWO_MODELS };
