# Requirements — Technical work items

High-level technical work defined by an architect role (`SYS`, `DA`, `OPS`, `FE`, ...): refactors, platform capabilities, infrastructure, technical debt. Work that does not pass through functional stories. The technical half of the backlog; [`../stories/`](../stories/README.md) is the functional half.

## Structure

```
docs/requirements/
└── <plan>/                   # kebab-case English; groups related requirements
    ├── README.md             # plan context + requirement index + recommended order
    └── NNN-slug.md           # one requirement; numbering restarts per plan
```

**Kind lives in the slug.** Verification work (auditing an area against a spec or quality bar) is `NNN-audit-slug.md` — same template, same lifecycle, the expected deliverable is the findings report. No kind folders, no kind field: the filename is the taxonomy.

## Lifecycle

```
Draft → Ready → In progress → Delivered → Closed
```

`Draft` is a proposed plan; `Ready` is the plan its owner approved, after reviewing its hours without AI: that review is mandatory and leaves a dated line in `## Changes` ("2026-12-24: estimate reviewed by <person>: 42 h → 36 h without AI; why"). In a repository linked to factory (`factory` in `crew.json`), committing the file loads the requirement into factory with its milestones and their estimates, and writes its `**Factory activity:**` link: proposed while `Draft`, approved from `Ready` on. `- **Factory:** skip` in the header keeps a requirement on a sensitive subject out of factory.

**Status vocabulary.** The header's `Status` holds one word of the lifecycle, in English: `Draft`, `Ready`, `In progress`, `Delivered` (built, awaiting the owner's validation), `Closed`. The branch, dates and notes go in `## Changes`. A delivery is validated when a dated line of `## Changes` records it ("2026-12-03: validated by <owner> in the browser"); until then the plugin lists the item as delivered and awaiting validation. Older spellings are still read as their state (`Delivered — human review pending`, `Delivered (…)`, `Entregado`, `Entregada`, `Entregado en dev (…)`), and a new file uses the canonical word.

Same semantics as stories, minus functional validation: a requirement is verified by its **expected deliverable** (does the artifact exist and behave as specified?), typically by the authoring architect role or `QA` in verdict mode. From Closed on, the file is immutable.

## Rules

- A requirement describes work to do. The decision taken belongs elsewhere: if executing it produces a decision with trade-offs, that decision is an ADR in `decisions/` and the requirement links it.
- The `## Estimation` table is filled at **planning**, by whoever executes: milestones estimated in two models before coding (without AI, and agentic: the agents' hours plus the person's), and real start/finish per milestone during execution. It closes with a **Total** row that sums every hours column, so the totals read per model. Tables on the columns of an earlier version (`Est. hours | Est. AI hours` with a Human review row, or without AI columns) were retired in 1.10.0: an open item moves its table to these columns before it closes, and a closed one keeps its figures. The empty section ships in this template because the author of a requirement is typically also its executor (an architect role); it stays empty until the work is taken. Closing with an incomplete table is invalid (see [`../AGENTS.md`](../AGENTS.md#estimation-discipline-mandatory)).
- The `## Verification` table is filled at the **same moment and by the same person**: writing the tests is work, and work that is not in the table is work that was not estimated. A requirement whose verification is `manual` or `not verified` is a legitimate outcome as long as the reason is written; silence is not (see [`../AGENTS.md`](../AGENTS.md#verification-discipline)).
- **The human test is a guide in the requirement.** Every `manual` row of `## Verification` has its entry in a `## Human test` section, written at planning after the Verification table: a `###` heading with the row's scenario name, then the setup (data, test accounts and devices, and where they come from; secrets are named by where they are kept and never written here), the numbered steps and the expected result the person confirms. The section appears only when the requirement has manual rows. When the agents' part ends, the agent shows it to the person and waits for their confirmation before reporting the requirement closed (`task-closure` skill). Shape of an entry:

  ```
  ## Human test

  ### Login with a locked account
  - **Setup:** local app on `npm run dev`; test account `locked@example.test` from the seed.
  - **Steps:**
    1. Open `/login` and sign in with the locked account.
    2. Read the message under the form.
  - **Expected:** the form says the account is locked and offers the unlock link; no session starts.
  ```
- Branch convention: `req/<plan>-NNN-slug`.

## Planning and estimation principles

Mandatory for every person or agent that writes a plan or sizes work in this repository; the `planning` skill reads this section before writing. It is the project's to fill: the reference sizes of its common pieces of work, what its framework and codebase already solve and where that inventory lives, and each criterion the owner defines while reviewing a plan. Write them as a numbered list, each with its date, and add every new one in the same change that corrects the plan.

(No principle declared yet.)

## Requirement template

```markdown
# NNN — Short title

- **Status:** Draft | Ready | In progress | Delivered | Closed
- **Plan:** <plan> ([README](README.md))
- **Date:** YYYY-MM-DD
- **Author role:** SYS | DA | OPS | ...
- **Branch:** (on In progress: `req/<plan>-NNN-slug`)
- **Depends on:** (requirements, stories, or ADRs that must land first, each as a link with its title: `[Title](NNN-slug.md)`; "None" if none)
- **Size:** (optional) trivial | small | standard | large
- **Blocked:** (optional) owner — what is needed; only while waiting on a person's decision, removed when answered

## Context

(What motivates this work, readable without the project history: what is already settled, what is still open and why this item comes now. Every reference is a link with its title, never a bare code. 2-4 paragraphs max.)

## Goal

(What must be true when this is done — phrased as verifiable outcomes, not activities.)

## Areas to investigate

(Open questions, files to read, patterns to validate. What the implementing agent must resolve.)

## Expected deliverable

(Artifacts this produces: code, schema, config, docs, ADR.)

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| | | | | | | | | |
| **Total** | | | | — | — | | | |

(Filled by the evaluating agent BEFORE implementation; Started/Finished recorded during execution as `YYYY-MM-DD HH:MM -ZZ:ZZ` — format and discipline in [`../AGENTS.md`](../AGENTS.md#estimation-discipline-mandatory). Every milestone is estimated in two models. `Est. without AI` is the milestone done by people alone, fixed before deciding who executes. The agentic model takes two columns: `Est. agentic: AI`, the agents' processing time (`0` when the milestone has no agent work), and `Est. agentic: person`, the person's time in that model: reviewing what the agents built, plus what only a person can do, such as a meeting. Human review has no row of its own and never adds to `Est. without AI`: the person tries what the agents built and confirms it behaves as asked. Every figure is reasoned from what the task implies. A row with person time says in its Notes, in one sentence, what the person concretely does and its minutes (which screen they look at, which flow they walk and on which device, what they decide and from what material), and the column carries those minutes in hours; a row an automated test covers completely gets `0`. Setup counts once per validation session, and the requirement's person minutes round up to the next 5, at least 10 per session (`planning` skill, section 4). Each row counts in its Notes the units it changes (queries, files, routes, screens, tables): `Est. without AI` comes from timing those units, and `Est. agentic: AI` from what the agent reads, writes and runs, estimated on its own. Where factory is connected, a line under the table contrasts the plan with the actual hours of similar tasks, or says there was no data. The plan ends with everything working and tested in local; deploys and production are tasks of their own. Each task is its own row, never a "Development" or "Tests" bucket, and its Notes say in plain words what it builds or proves. `Actual hours` are the person's time, contrasted with `Est. agentic: person`; `Actual AI hours` come from a capture, or `—` when nothing measured them. The **Total** row sums every hours column, so the plan reads per model: without AI, and agentic as AI hours plus person hours. A reader must never have to add a column themselves.)

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| | | | | |

(Filled at planning alongside the estimation, by whoever executes. One row per behavior this work item must leave verifiable. `Level`: unit / integration / contract / e2e / manual. `Harness`: what the project declares in `crew.json` `testing`, or `none`. `Artifact`: the path of the test, or what blocks writing it. `Status`: planned / written / passing / not verified — reason. Each `manual` row has its entry in `## Human test`, after this table. Discipline in [`../AGENTS.md`](../AGENTS.md#verification-discipline).)

## Changes

- (The review of the estimate, before Ready: date, who, hours without AI proposed → agreed, why. Later, only if the goal changes after In progress: date, what, why.)
```
