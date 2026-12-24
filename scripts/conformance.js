#!/usr/bin/env node
// Print the effective standard for a work item, or check files against it.
//
//   node scripts/conformance.js <work-item-path>           # the standard
//   node scripts/conformance.js --check <file> [<file>...] # conformance report
//
// Same resolver the shape guard uses (hooks/lib/standards.js), so what a role
// reads here is exactly what the guard will hold it to. Exit code 1 when a
// checked file does not conform; 0 otherwise.
const { resolve: resolvePath } = require("node:path");
const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("../hooks/lib/standards");
const { problems, TWO_MODELS } = require("../hooks/lib/shape");
const { retiredShape } = require("../hooks/lib/standards");
const { personWithoutAction, ratios, repeatedRatio } = require("../hooks/lib/estimation");

// A repeated AI-to-without-AI ratio, said in a line that names the rule.
function ratioNotice({ ratio, count, of }) {
  return (
    `${count} of ${of} milestones carry Est. agentic: AI at ${ratio} of Est. without AI. Estimate the AI figure ` +
    "on its own, from what the agent reads, writes and runs (planning skill, section 4). This does not block."
  );
}
const { statusOf, statusKind, estimateReviewRecorded } = require("../hooks/lib/work-status");
const { missingGuides } = require("../hooks/lib/human-test");

// The project's own planning principles: a section of its requirements README
// whose heading names principles of planning or estimation, in English or
// Spanish, and that holds at least one list item. Returns where it is.
function planningPrinciples(target) {
  const cut = target.replace(/\\/g, "/").search(/\/docs\/(stories|requirements)\//);
  if (cut < 0) return null;
  const file = resolvePath(target.slice(0, cut), "docs", "requirements", "README.md");
  if (!existsSync(file)) return null;
  const parts = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split(/^(?=#{1,3}[ \t])/m);
  for (const part of parts) {
    const heading = (part.match(/^#{2,3}[ \t]+([^\n]+)/) || [])[1] || "";
    if (!/principles|principios/i.test(heading) || !/plan|estima/i.test(heading)) continue;
    if (/^\s*(?:\d+\.|[-*])\s+\S/m.test(part)) return { file, heading: heading.trim() };
  }
  return null;
}

function describe(std, target) {
  const lines = [
    `Effective standard: ${std.kind} — source: ${std.source === "project" ? "project template" : "crew template"} (${std.template})`,
    `Header fields: ${std.header.join(", ") || "(none)"}`,
    `Sections: ${std.sections.join(", ") || "(none)"}`,
  ];
  for (const [name, cols] of Object.entries(std.tables)) lines.push(`Table "${name}": ${cols.join(" | ")}`);
  for (const [name, cols] of Object.entries(std.optionalTables)) {
    lines.push(`Table "${name}" (added at planning, when present): ${cols.join(" | ")}`);
  }
  if (std.total) lines.push("The estimation table closes with a **Total** row.");
  lines.push(...estimationNotes(std));
  for (const d of std.deviations) {
    lines.push(`Deviation applied: ${d.action} ${d.scope || ""} ${d.target} — ${d.reason}`.replace(/\s+/g, " "));
  }
  for (const bad of std.invalid) lines.push(`Deviation ignored (no rationale or unknown grammar): ${bad}`);
  const own = target && planningPrinciples(target);
  if (own) {
    lines.push(
      `Planning principles of this project: ${own.file} § ${own.heading}. Read them before writing the plan; ` +
        "a criterion the owner defines while reviewing it is added there, dated, in the same change.",
    );
  }
  return lines.join("\n");
}

// How to fill the two models of an estimate, printed with the standard so a
// role never has to guess; plus the notice when the project's template still
// carries the columns of an earlier version.
const TWO_MODELS_NOTE =
  "Every milestone is estimated in two models. Est. without AI: the milestone done by people alone. Agentic: " +
  "Est. agentic: AI for the agents' time (0 when the milestone has no agent work) and Est. agentic: person for the " +
  "person's time in that model, which is reviewing the agents' work plus what only a person can do, such as a " +
  "meeting. Human review has no row of its own and never adds to the figure without AI. Every figure is reasoned " +
  "from what the task implies: each row counts in its Notes the units it changes (queries, files, routes, screens, " +
  "tables) and the figure without AI comes from those units; the AI figure comes from what the agent reads, writes " +
  "and runs, estimated on its own; the plan ends with everything working and tested in local; a row with person time says in its Notes what the person concretely does and its " +
  "minutes, setup counts once per validation session, and the requirement's person minutes round up to the next 5. " +
  "Actual hours are the person's; Actual AI hours come from a capture, or \"—\" when none measured them. " +
  "The **Total** row sums every hours column, so the totals read per model.";

function estimationNotes(std) {
  if (std.retiredTemplate) {
    const shape = retiredShape(std.retiredTemplate) === "legacy" ? "has no AI columns" : "carries one person figure with human review as its own row";
    return [
      `Notice: the Estimation table of this project's template (${std.template}) ${shape}, a crew shape retired in 1.10.0. ` +
        `Work items are checked against the current columns, ${TWO_MODELS}; update the template to them.`,
      TWO_MODELS_NOTE,
    ];
  }
  const cols = std.tables.Estimation || Object.entries(std.optionalTables).find(([n]) => /^estimation$/i.test(n))?.[1];
  if (!cols) return [];
  if (!cols.some((c) => /ag[eé]nti/i.test(c))) return [];
  return [TWO_MODELS_NOTE];
}

function main(argv) {
  const check = argv[0] === "--check";
  const targets = (check ? argv.slice(1) : argv).map((p) => resolvePath(p));
  if (!targets.length) {
    console.error("Usage: conformance.js <work-item-path> | --check <file> [<file>...]");
    return 2;
  }
  let failed = 0;
  const planRatios = [];
  let checkedItems = 0;
  for (const target of targets) {
    const std = resolve(target);
    if (!std) {
      console.log(`${target}: not a work item under docs/stories or docs/requirements (README.md files are indexes)`);
      continue;
    }
    if (!check) {
      console.log(describe(std, target));
      continue;
    }
    if (!existsSync(target)) {
      console.log(`${target}: missing`);
      failed++;
      continue;
    }
    const text = readFileSync(target, "utf8");
    const found = problems(text, std);
    console.log(found.length ? `${target}: does not conform\n  - ${found.join("\n  - ")}` : `${target}: conforms (${std.source} template)`);
    if (std.retiredTemplate) console.log(`  · notice: ${estimationNotes(std)[0].replace(/^Notice: /, "")}`);
    for (const row of personWithoutAction(text)) {
      console.log(
        `  · notice: milestone "${row}" has person time and its Notes do not say what the person does and its ` +
          "minutes (planning skill, section 4). This does not block.",
      );
    }
    for (const gap of missingGuides(text)) console.log(`  · notice: ${gap} (planning skill, section 4). This does not block.`);
    const rows = ratios(text);
    if (rows.length && ["ready", "in-progress"].includes(statusKind(statusOf(text))) && !estimateReviewRecorded(text)) {
      console.log(
        "  · notice: ## Changes does not say who reviewed the estimate. The person in charge of the project reviews " +
          "the hours without AI before Ready (planning skill, section 4). This does not block.",
      );
    }
    planRatios.push(...rows);
    checkedItems++;
    const same = repeatedRatio(rows);
    if (same) console.log(`  · notice: ${ratioNotice(same)}`);
    if (found.length) failed++;
  }
  const plan = checkedItems > 1 ? repeatedRatio(planRatios) : null;
  if (plan) console.log(`plan (${checkedItems} work items): notice: ${ratioNotice(plan)}`);
  return failed ? 1 : 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { describe, estimationNotes, planningPrinciples, main };
