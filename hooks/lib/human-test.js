// The human test of a work item: each `manual` row of ## Verification has an
// entry in ## Human test (## Prueba humana), under a ### heading with the
// row's scenario name, holding numbered steps and the expected result.
// Read by `conformance.js --check` for a notice that never blocks.
const { sections, firstTable } = require("./standards");

const norm = (s) => String(s || "").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

function manualScenarios(text) {
  const section = sections(text).find((s) => /^(verification|verificaci[oó]n)$/i.test(s.name));
  const table = section && firstTable(section.body);
  if (!table) return [];
  const level = table.columns.findIndex((c) => /^(level|nivel)/i.test(c));
  const scenario = table.columns.findIndex((c) => /^(scenario|escenario)/i.test(c));
  if (level < 0) return [];
  return table.rows
    .filter((r) => /manual/i.test(r[level] || ""))
    .map((r) => (r[scenario >= 0 ? scenario : 0] || "").trim())
    .filter(Boolean);
}

function entries(text) {
  const section = sections(text).find((s) => /^(human test|prueba humana)$/i.test(s.name));
  if (!section) return null;
  return section.body
    .split(/^###[ \t]+/m)
    .slice(1)
    .map((part) => {
      const [heading, ...rest] = part.split("\n");
      const body = rest.join("\n");
      return {
        name: norm(heading),
        steps: /^\s*1[.)]\s+\S/m.test(body),
        expected: /\b(expected|esperad[oa])\b/i.test(body),
      };
    });
}

// One line per manual scenario whose guide is missing or incomplete.
function missingGuides(content) {
  const text = String(content || "").replace(/\r\n/g, "\n");
  const manual = manualScenarios(text);
  if (!manual.length) return [];
  const found = entries(text);
  return manual.flatMap((name) => {
    const key = norm(name);
    const entry = found && found.find((e) => e.name && (e.name.includes(key) || key.includes(e.name)));
    if (!entry) return [`manual scenario "${name}" has no entry in ## Human test (setup, numbered steps, expected result)`];
    const lacks = [!entry.steps && "numbered steps", !entry.expected && "an expected result"].filter(Boolean);
    return lacks.length ? [`the ## Human test entry for "${name}" lacks ${lacks.join(" and ")}`] : [];
  });
}

module.exports = { missingGuides, manualScenarios };
