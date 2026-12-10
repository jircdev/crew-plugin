// The ## Estimation table of a work item, read by column NAME so the readers
// (closure gate, timestamp guard, metrics, work state) agree on what each cell
// means whatever the table's width or order.
//
// Every field is found by its header, in English or Spanish: Milestone,
// Est. without AI, Est. agentic: AI, Est. agentic: person, Started, Finished,
// Actual hours, Actual AI hours, Notes. A column the header does not name is a
// column the table does not carry: its cells are never guessed from their
// position. Only the row label falls back to the first column, since that is
// what a table row is.
//
// Three shapes are understood. The current one carries the two models of an
// estimate: `est` is the work done without AI, `estAi` and `estPerson` are the
// agentic model (the agents' time, and the person's time reviewing it plus
// what only a person can do). The single-model one (Est. hours | Est. AI
// hours, human review as its own row) and the pre-AI one were retired in
// 1.10.0 for new work (see CHANGELOG) and are still read here, so closed items
// keep their figures in metrics and in factory; in both, `est` is the person
// figure.
const { sections, firstTable, TOTAL_ROW, LEGACY_COLUMNS, SINGLE_MODEL_COLUMNS } = require("./standards");

const AI = /\b(ai|ia)\b/i;
const EST = /^est/i;
// "Est. without AI", "Est. sin IA", "Est. no-AI hours".
const NO_AI = (h) => /\b(without|sin|no)[\s-]+(ai|ia)\b/i.test(h);
// "Est. agentic: person", "Est. agéntica: persona".
const AGENTIC_PERSON = (h) => /ag[eé]nti/i.test(h) && /\bperson/i.test(h);
const MATCH = {
  milestone: (h) => /^(milestone|hito|etapa|fase|step)/i.test(h),
  estPerson: (h) => EST.test(h) && AGENTIC_PERSON(h),
  estAi: (h) => EST.test(h) && AI.test(h) && !NO_AI(h) && !AGENTIC_PERSON(h),
  actualAi: (h) => AI.test(h) && !EST.test(h) && /(actual|real)/i.test(h),
  est: (h) => EST.test(h) && !AGENTIC_PERSON(h) && (NO_AI(h) || !AI.test(h)),
  started: (h) => /^(started|start|inicio|iniciado|comienzo|empezado)/i.test(h),
  finished: (h) => /^(finished|finish|end|fin|finalizado|terminado|cierre)\b/i.test(h),
  actual: (h) => !AI.test(h) && /^(actual|real|horas reales)/i.test(h),
  notes: (h) => /^(notes|notas)/i.test(h),
};
const FIELDS = Object.keys(MATCH);

// Column index per field, or null for a field the header does not name.
function layout(columns) {
  const at = { ai: columns.some((c) => AI.test(c)), twoModels: columns.some((c) => MATCH.estPerson(c)) };
  for (const field of FIELDS) {
    const i = columns.findIndex((c) => MATCH[field](c));
    at[field] = i >= 0 ? i : null;
  }
  if (at.milestone === null) at.milestone = 0;
  return at;
}

function rowOf(cells, at) {
  const get = (field) => (at[field] === null || at[field] === undefined ? undefined : cells[at[field]] || "");
  return {
    cells,
    milestone: cells[at.milestone] || "",
    est: get("est"),
    estAi: get("estAi"),
    estPerson: get("estPerson"),
    started: get("started"),
    finished: get("finished"),
    actual: get("actual"),
    actualAi: get("actualAi"),
    notes: get("notes"),
    total: TOTAL_ROW.test(cells[at.milestone] || ""),
  };
}

// { columns, ai, twoModels, rows } for the first table under ## Estimation, or null when
// the section is missing. Blank rows (only pipes, dashes, spaces) are dropped.
function estimationTable(content) {
  const text = String(content || "").replace(/\r\n/g, "\n");
  const section = sections(text).find((s) => /^estimation$/i.test(s.name));
  if (!section) return null;
  const table = firstTable(section.body);
  if (!table) return { columns: [], ai: false, twoModels: false, rows: [] };
  const at = layout(table.columns);
  const rows = table.rows.filter((r) => r.join("").replace(/[|\s-]/g, "") !== "").map((r) => rowOf(r, at));
  return { columns: table.columns, ai: at.ai, twoModels: at.twoModels, rows };
}

// Hours in a cell ("1.5", "1,5", "2 h"); null when the cell holds no number.
function hours(cell) {
  const n = parseFloat(String(cell || "").replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

// Milestones whose agentic person figure is above zero and whose Notes do not
// say what the person does with its minutes ("walks the login flow in a local
// browser, 15 min"). Read by `conformance.js --check` for a notice that never
// blocks; the closing gate keeps checking only the table's shape.
const MINUTES = /\d+(?:\s*[–-]\s*\d+)?\s*(?:min\b|mins\b|minutes?\b|minutos?\b|')/i;
function personWithoutAction(content) {
  const table = estimationTable(content);
  if (!table || !table.twoModels) return [];
  return table.rows
    .filter((r) => !r.total && (hours(r.estPerson) || 0) > 0)
    .filter((r) => {
      const notes = String(r.notes || "").trim();
      return !MINUTES.test(notes) || notes.split(/\s+/).length < 4;
    })
    .map((r) => r.milestone.trim());
}

// The AI-to-without-AI ratio of each milestone that carries both figures,
// rounded to two decimals ("0.2" for 1 h of AI on 5 h without AI).
function ratios(content) {
  const table = estimationTable(content);
  if (!table || !table.twoModels) return [];
  return table.rows
    .filter((r) => !r.total)
    .map((r) => ({ milestone: r.milestone.trim(), est: hours(r.est), ai: hours(r.estAi) }))
    .filter((r) => r.est > 0 && r.ai > 0)
    .map((r) => ({ milestone: r.milestone, ratio: Math.round((r.ai / r.est) * 100) / 100 }));
}

// When the same rounded ratio holds in more than half of the rows (and at
// least four rows carry both figures), the AI figure was most likely derived
// from the figure without AI instead of estimated from what the agent does.
// Returns { ratio, count, of } or null. Read by `conformance.js --check`,
// per work item and across the whole set it checks; it never blocks.
const RATIO_MIN_ROWS = 4;
function repeatedRatio(rows) {
  if (rows.length < RATIO_MIN_ROWS) return null;
  const counts = new Map();
  for (const r of rows) counts.set(r.ratio, (counts.get(r.ratio) || 0) + 1);
  const [ratio, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return count * 2 > rows.length ? { ratio, count, of: rows.length } : null;
}

module.exports = {
  estimationTable,
  hours,
  layout,
  personWithoutAction,
  ratios,
  repeatedRatio,
  LEGACY_COLUMNS,
  SINGLE_MODEL_COLUMNS,
};
