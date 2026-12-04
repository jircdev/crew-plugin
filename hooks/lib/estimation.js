// The ## Estimation table of a work item, read by column NAME so the readers
// (closure gate, timestamp guard, metrics, work state) agree on what each cell
// means whatever the table's width or order.
//
// Every field is found by its header, in English or Spanish: Milestone,
// Est. hours, Est. AI hours, Started, Finished, Actual hours, Actual AI hours,
// Notes. A column the header does not name is a column the table does not
// carry: its cells are never guessed from their position. Only the row label
// falls back to the first column, since that is what a table row is.
//
// Two shapes are understood: the current one (with the AI columns) and the
// legacy one (Milestone | Est. hours | Started | Finished | Actual hours |
// Notes), accepted until the next minor version (see CHANGELOG).
const { sections, firstTable, TOTAL_ROW, LEGACY_COLUMNS } = require("./standards");

const AI = /\b(ai|ia)\b/i;
const MATCH = {
  milestone: (h) => /^(milestone|hito|etapa|fase|step)/i.test(h),
  estAi: (h) => AI.test(h) && /^est/i.test(h),
  actualAi: (h) => AI.test(h) && !/^est/i.test(h) && /(actual|real)/i.test(h),
  est: (h) => !AI.test(h) && /^est/i.test(h),
  started: (h) => /^(started|start|inicio|iniciado|comienzo|empezado)/i.test(h),
  finished: (h) => /^(finished|finish|end|fin|finalizado|terminado|cierre)\b/i.test(h),
  actual: (h) => !AI.test(h) && /^(actual|real|horas reales)/i.test(h),
  notes: (h) => /^(notes|notas)/i.test(h),
};
const FIELDS = Object.keys(MATCH);

// Column index per field, or null for a field the header does not name.
function layout(columns) {
  const at = { ai: columns.some((c) => AI.test(c)) };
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
    started: get("started"),
    finished: get("finished"),
    actual: get("actual"),
    actualAi: get("actualAi"),
    notes: get("notes"),
    total: TOTAL_ROW.test(cells[at.milestone] || ""),
  };
}

// { columns, ai, rows } for the first table under ## Estimation, or null when
// the section is missing. Blank rows (only pipes, dashes, spaces) are dropped.
function estimationTable(content) {
  const text = String(content || "").replace(/\r\n/g, "\n");
  const section = sections(text).find((s) => /^estimation$/i.test(s.name));
  if (!section) return null;
  const table = firstTable(section.body);
  if (!table) return { columns: [], ai: false, rows: [] };
  const at = layout(table.columns);
  const rows = table.rows.filter((r) => r.join("").replace(/[|\s-]/g, "") !== "").map((r) => rowOf(r, at));
  return { columns: table.columns, ai: at.ai, rows };
}

// Hours in a cell ("1.5", "1,5", "2 h"); null when the cell holds no number.
function hours(cell) {
  const n = parseFloat(String(cell || "").replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

module.exports = { estimationTable, hours, layout, LEGACY_COLUMNS };
