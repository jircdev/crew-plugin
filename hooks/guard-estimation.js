// PreToolUse hook: closure gates for a story/requirement. Two of them, each
// with its own opt-in, both pure content checks on Edit|Write — no network, no
// LLM, and anything unexpected fails open.
//
//   · estimation — no transition to Closed with an incomplete table, totals
//     included (crew standard: "closure with an incomplete estimation table is
//     invalid"). Always active in team; in solo only when "metrics": true.
//   · verification — no transition to Closed without stating how the work was
//     verified. Active only when crew.json declares `testing`, in either mode:
//     declaring what the project can verify is what makes the silence a defect.
//
// In factory mode (crew.json `factory` with a projectId) the estimate lives in
// the factory activity, so the estimation gate asks for the link instead of the
// table, in either mode: the `**Factory activity:**` header, or the block that
// factory's story sync writes under the header. A requirement gets that header
// when it is committed (scripts/sync-requirements.js), so by closing time the
// gate only confirms it; `**Factory:** skip` answers it too.
const { readFileSync, existsSync } = require("node:fs");
const { dirname } = require("node:path");
const { configFor } = require("./lib/config");
const { findRoot } = require("./lib/ceilings");
const { unbacked } = require("./lib/receipts");
const { uncovered } = require("./lib/criteria");
const { factoryMode } = require("./lib/factory");
const { factoryLinked } = require("./lib/activity-rules");
const { factorySkipped } = require("./lib/factory-skip");
const { estimationTable } = require("./lib/estimation");
const { retiredShape } = require("./lib/standards");

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason + " [Why blocked & how to fix: enforcement.md in the crew plugin docs — docs/en/enforcement.md]",
      },
    }),
  );
  process.exit(0);
}

function resultingContent(input, path) {
  if (input.tool_name === "Write") return input.tool_input.content || "";
  if (!existsSync(path)) return "";
  const current = readFileSync(path, "utf8");
  const oldStr = input.tool_input.old_string || "";
  const newStr = input.tool_input.new_string || "";
  if (!oldStr || !current.includes(oldStr)) return "";
  return input.tool_input.replace_all
    ? current.split(oldStr).join(newStr)
    : current.replace(oldStr, newStr);
}

// Data rows of the first table under `## <heading>`, as trimmed cell arrays.
function tableRows(content, heading) {
  const section = content.split(new RegExp(`^##\\s+(?:${heading})\\s*$`, "im"))[1];
  if (section === undefined) return null;
  return section
    .split(/^##\s/m)[0]
    .split("\n")
    .filter((l) => /^\s*\|/.test(l))
    .slice(2) // drop header + separator
    .filter((r) => r.replace(/[|\s-]/g, "") !== "")
    .map((r) => r.split("|").slice(1, -1).map((c) => c.trim()));
}

// The total row carries no timestamps by construction — it sums the milestones,
// it is not one. A table with the AI columns fills them too: "—" in Actual AI
// hours is an answer (no capture measured it), an empty cell is not. A table
// on the two models also fills the person hours of the agentic model. The
// earlier tables (single model, or no AI columns) were retired in 1.10.0: a
// work item closes only on the two models.
function estimationIncomplete(content) {
  const table = estimationTable(content);
  if (table === null) return "no Estimation section found";
  const retired = retiredShape(table.columns);
  if (retired) {
    return retired === "single-model"
      ? "the estimation table is the single-model table of 1.8, retired in 1.10.0 (Est. hours becomes Est. without AI, " +
          "Est. AI hours becomes Est. agentic: AI, and the Human review row goes away, its hours moving to Est. agentic: person " +
          "of the task they review)"
      : "the estimation table has no AI columns, a shape retired in 1.10.0 (Est. hours becomes Est. without AI, and each " +
          "milestone gains Est. agentic: AI, Est. agentic: person and Actual AI hours)";
  }
  const milestones = table.rows.filter((r) => !r.total);
  const totals = table.rows.filter((r) => r.total);
  if (milestones.length === 0) return "the estimation table has no milestone rows";
  for (const r of milestones) {
    if ([r.milestone, r.est, r.started, r.finished, r.actual].some((c) => !c)) {
      const est = table.twoModels ? "Est. without AI" : "Est. hours";
      return `milestone "${r.milestone || "?"}" is missing ${est}, Started, Finished, or Actual hours`;
    }
    if (table.ai && (!r.estAi || !r.actualAi)) {
      return `milestone "${r.milestone}" is missing Est. AI hours or Actual AI hours (0 when it has no agent work, "—" when no capture measured it)`;
    }
    if (table.twoModels && !r.estPerson) {
      return `milestone "${r.milestone}" is missing Est. agentic: person (the person's hours in the agentic model: reviewing the agents' work plus what only a person can do; 0 when there is none)`;
    }
  }
  if (totals.length === 0) {
    return "the estimation table has no **Total** row (estimated and actual hours summed)";
  }
  const total = totals[0];
  if (!total.est || !total.actual) {
    return "the **Total** row is missing estimated or actual hours";
  }
  if (table.ai && (!total.estAi || !total.actualAi)) {
    return "the **Total** row is missing estimated or actual AI hours";
  }
  if (table.twoModels && !total.estPerson) {
    return "the **Total** row is missing the person hours of the agentic model";
  }
  return null;
}

// Only reachable when crew.json declares `testing`: the project said what it
// can verify, so a work item closing without saying how it was verified is
// incomplete by its own declaration. Undeclared ⇒ never checked.
function verificationIncomplete(content, receiptsRoot, criteria) {
  const rows = tableRows(content, "Verification|Verificación");
  if (rows === null) return "no Verification section found";
  if (rows.length === 0) return "the Verification table has no rows";
  for (const cells of rows) {
    // cells: [Scenario, Level, Harness, Artifact, Status]
    if (cells.slice(0, 5).some((c) => c === "")) {
      return `verification row "${cells[0] || "?"}" is missing level, harness, artifact or status`;
    }
    // testing.receipts: a pass must point at a run, never at a claim.
    if (receiptsRoot && /^passing/i.test(cells[4])) {
      const gap = unbacked(receiptsRoot, cells);
      if (gap) return `verification row "${cells[0]}" is passing but ${gap}`;
    }
  }
  const missing = criteria ? uncovered(content, rows) : [];
  if (missing.length) return `acceptance criteria ${missing.map((n) => `AC${n}`).join(", ")} are cited by no verification row`;
  return null;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
  if (input.tool_name !== "Edit" && input.tool_name !== "Write") process.exit(0);

  const path = (input.tool_input && input.tool_input.file_path) || "";
  if (!/docs[\\/](stories|requirements)[\\/].+\.md$/i.test(path)) process.exit(0);

  const cfg = configFor(path, input.cwd);
  // Two independent opt-ins. The estimation gate is the metrics discipline
  // (solo skips it unless metrics are on); the verification gate is the
  // `testing` declaration, which stands on its own — a solo repo that declared
  // what it can verify still has to say how it verified.
  const factory = factoryMode(cfg);
  const gateEstimation = factory || !(cfg && cfg.mode === "solo" && cfg.metrics !== true);
  const gateVerification = !!(cfg && cfg.testing);
  if (!gateEstimation && !gateVerification) process.exit(0);

  const content = resultingContent(input, path);
  if (!content) process.exit(0);

  const closing = /\*\*(Status|Estado):\*\*\s*(Closed|Cerrad[oa])\b/i.test(content.slice(0, 600));
  if (!closing) process.exit(0);

  // Only gate the transition: if the file on disk is already Closed,
  // guard-immutable owns that case.
  if (existsSync(path)) {
    const header = readFileSync(path, "utf8").slice(0, 600);
    if (/\*\*(Status|Estado):\*\*\s*(Closed|Cerrad[oa])\b/i.test(header)) process.exit(0);
  }

  if (factory && !factoryLinked(content) && !factorySkipped(content)) {
    deny(
      `Cannot close this work item: no **Factory activity:** header. This project runs in ` +
        `factory mode (crew.json \`factory\`), where the estimate, state and time live in ` +
        `the factory activity. Add a header line \`- **Factory activity:** <activity uuid>\` ` +
        `linking it (\`**Factory task:**\` is accepted too), or sync the story with factory ` +
        `so its \`<!-- factory:start -->\` block is in the header, then close. A requirement gets ` +
        `the header by itself when it is committed; \`- **Factory:** skip\` keeps a work item out of factory.`,
    );
  }

  const problem = gateEstimation && !factory ? estimationIncomplete(content) : null;
  if (problem) {
    deny(
      `Cannot close this work item: ${problem}. Complete the estimation table ` +
        `(Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | ` +
        `Finished | Actual hours | Actual AI hours, closed by a **Total** row) with real ` +
        `timezone-stamped timestamps before setting Status to Closed (crew standard).`,
    );
  }

  if (gateVerification) {
    const receiptsRoot = cfg.testing.receipts ? findRoot(dirname(path)) || dirname(path) : null;
    const gap = verificationIncomplete(content, receiptsRoot, cfg.testing.criteria);
    if (gap) {
      deny(
        `Cannot close this work item: ${gap}. This project declares \`testing\` in ` +
          `crew.json, so every work item states how it was verified — one row per ` +
          `scenario (Scenario | Level | Harness | Artifact | Status). "Not verified" ` +
          `is a valid status; leaving the question unanswered is not.`,
      );
    }
  }
} catch {
  // Fail open: a guard bug must never block legitimate work.
}
process.exit(0);
