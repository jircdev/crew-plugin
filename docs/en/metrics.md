# Metrics

Every implemented item closes with an `## Estimation` table — added at planning by whoever executes it (a story is authored without one; hours are not the analyst's deliverable). Filled with real-time timestamps and closed under the [estimation gate](enforcement.md#estimation-closure-gate), those tables become a dataset: `/crew:metrics` reads them and reports how long work actually takes versus what was estimated. This page covers the discipline that makes the numbers reliable, what the report says, and what decisions it feeds.

## Table

```markdown
## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| API contract | 2 | 0.3 | 0.25 | 2026-07-14 09:12 -03:00 | 2026-07-14 09:50 -03:00 | 0.6 | 0.2 | 3 endpoints and 2 payload types; the person reads the contract (5 min) and tries two calls from a local client (10 min): 15 min |
| Implementation | 4 | 0.8 | 0.5 | 2026-07-14 11:20 -03:00 | 2026-07-15 10:40 -03:00 | 1.2 | 1.1 | 3 routes, 2 screens and 1 table; session interrupted, ~18h gap; the person walks the three flows in a local browser, 10 min each: 30 min |
| Kickoff meeting | 1 | 0 | 1 | 2026-07-15 10:45 -03:00 | 2026-07-15 11:45 -03:00 | 1 | — | person only: the same in both models |
| **Total** | 7 | 1.1 | 1.75 | — | — | 2.8 | 1.3 | |
```

`Milestone` and the estimates are filled by **whoever executes**, at planning, before coding. Every milestone is estimated in two models of the same work, and the table above reads "without AI, 7 hours; agentic, 1.1 of AI and 1.75 of a person":

- **Without AI (`Est. without AI`):** what the milestone takes when people do all of it. It is fixed before deciding who executes, so nobody inflates it to show leverage.
- **Agentic (`Est. agentic: AI` and `Est. agentic: person`):** the agents' processing time (`0` says the milestone has no agent work), and the person's time in that model: reviewing what the agents built, plus what only a person can do, such as a meeting. An empty cell says nobody estimated it.
- **Human review belongs to the agentic model.** It has no row of its own: its hours go in `Est. agentic: person` of the task it reviews, and they never add to the figure without AI. The person tries what the agents built and confirms it behaves as asked. Every figure is reasoned from what the task implies: a row with person time says in its Notes, in one sentence, what the person concretely does and its minutes, timed as if doing it yourself (looking at a screen takes about 5, walking a flow in a local browser 10 to 15), and a row an automated test covers completely gets `0`. Setup counts once per validation session, and the requirement's person minutes round up to the next 5, at least 10 per session. The [`planning` skill](../../skills/planning/SKILL.md), section 4, has the full rule; `conformance.js --check` prints a notice, without blocking, for a row with person time whose Notes give no minutes.
- **Figures come from the inventory and from the agent's work.** Each row counts in its Notes the units it changes, counted in the code (queries, files, routes, screens, tables), and `Est. without AI` is reasoned from those units, telling the repetitive ones apart from those that need their own judgment. `Est. agentic: AI` is estimated on its own, from what the agent reads, writes and runs and how long the suite takes; `conformance.js --check` prints a notice, without blocking, when one ratio between the two repeats in most rows. In a repository connected to factory, the plan is contrasted with the actual hours of similar tasks before delivery. A second agent with the `qa-test-architect` lens reviews it for copied figures, repeated ratios and unjustified margins, and a figure the person objects to is held when grounded, or corrected naming the evidence that changed it.
- **The plan ends in local.** It closes with everything working and tested on the development machine, the human test included. Deploys, store submissions and moves to production are tasks of their own, with their own yes.
- **What the person tries is a guide in the work item.** Each behavior the person tries is a `manual` row of `## Verification`, with its entry in a `## Human test` section: the setup (data, test accounts, devices), the numbered steps and the expected result. When the agents finish, the agent shows that guide to the person and waits: the item is reported closed only after the person confirms the test or marks it pending ([`task-closure` skill](../../skills/task-closure/SKILL.md)). `conformance.js --check` prints a notice, without blocking, for a manual row without its entry.

### Who reviews the estimate

**The person in charge of the project reviews the hours without AI of every plan before work starts.** It is mandatory: the agent proposes, and the plan is a proposal until that person goes over it.

1. **The agent shows the plan so it can be reviewed.** Each task appears with what it includes, how much there is to change and its hours. The agent points out what to look at first: the largest figures, the ones with the least evidence and what was left out.
2. **The person confirms or corrects.** The question they answer is "how long would this take a person, without AI?". When they can, they think of their own figure before reading the agent's, because the first number seen pulls the answer towards it.
3. **The review is written down.** A dated line under `## Changes` says who reviewed, the figure proposed, the figure agreed and why it changed. Those corrections show, over time, where the agent estimates high or low.
4. **The plan is approved.** Its status moves to `Ready`; in a project connected to factory, the plan stops being a proposal there too.

**What each figure is for.** The hours without AI are a reference for budgeting and for study. The real cost comes from what was recorded: the hours the person confirms when a task closes, the hours the agents worked and the meetings of the project. The estimate stays as agreed when the real hours come out different, since that difference is what is being studied. It is read by task and by project, and it never rates a person.

`conformance.js --check` prints a notice, without blocking, for a plan in `Ready` or `In progress` whose review was not written down.

### What is recorded during the work

`Started`, `Finished`, `Actual hours` and `Actual AI hours` are recorded during execution. `Actual hours` is the person's time; `Actual AI hours` comes from a capture (factory, the harness's session log); a figure typed from memory loses its value as evidence, and `—` says nothing measured it. Each actual is contrasted with its estimate in the agentic model: `Actual hours` with `Est. agentic: person`, `Actual AI hours` with `Est. agentic: AI`. Timestamps carry a mandatory timezone offset: `YYYY-MM-DD HH:mm ±TZ` (`Z` accepted).

**Earlier tables.** The table on `Est. hours | Est. AI hours` with a Human review row (1.8 and earlier) and the one on the six columns without AI were retired in 1.10.0. A new work item on them deviates from the standard and an open one closes only on the nine columns; an item already written on them stays editable, and `/crew:metrics` and the factory sync still read closed items as they are. A project template still on one of them gives way to the current columns, and `conformance.js` asks for the template to be updated. To move a table over: `Est. hours` becomes `Est. without AI`, `Est. AI hours` becomes `Est. agentic: AI`, and the hours of the Human review row are spread into `Est. agentic: person` of the tasks they review.

## Real-time discipline

The numbers are only worth aggregating if they were never reconstructed. The rule:

- Write `Started` **at the moment the milestone begins**.
- Write `Finished` **immediately when it closes** — before starting the next milestone.
- `Actual hours` is the time actually worked within that span; it can be below the wall-clock span (pauses), never above it.

With `"metrics": true` in `crew.json`, the [timestamps guard](enforcement.md#timestamps) enforces this mechanically: a newly written cell must parse, must be within 15 minutes of the machine clock, `Finished` ≥ `Started`, and `Actual hours` ≤ wall-clock × 1.05. Backdating is rejected — the deny message hands you the correct current time. And the [estimation gate](enforcement.md#estimation-closure-gate) refuses to close an item whose table is incomplete, so a `Closed` item is by construction a fully-measured item.

### Interrupted sessions

Session dies mid-milestone, you resume tomorrow: write `Finished` with the **real resumption time** when the milestone actually closes, and note the gap in `Notes`. Do not backdate. The wall-clock span will include the pause, and that is by design (see the limitation below). `Actual hours` is where the honest keyboard figure lives.

## `/crew:metrics` report

```
/crew:metrics             # everything
/crew:metrics 2026-07     # only items closed in that month
/crew:metrics --csv       # also write docs/work/metrics.csv
```

The command runs [`../../scripts/metrics.js`](../../scripts/metrics.js), which scans `docs/stories/**` and `docs/requirements/**` for items with `Status: Closed` and a usable estimation table (at least one parseable `Started` and `Finished`). Per item:

| Column | Meaning |
|---|---|
| Lead (days) | File creation (from git history) → last `Finished`. The full life of the item, from written down to done. |
| Exec (h) | First `Started` → last `Finished`. The execution window, once work actually began. |
| Est (h) | The person estimate the actual is contrasted with: the sum of `Est. agentic: person` on a two-model table, of `Est. hours` on an earlier one. |
| Actual (h) | Sum of `Actual hours` across milestones. |
| Deviation | `(Actual − Est) / Est`, as a percentage. Positive = took longer than estimated. |
| Est AI (h), Actual AI (h), AI deviation | Shown once some item carries AI columns. They sum `Est. AI hours` and `Actual AI hours` (a `—` adds nothing), and the AI deviation is `(Actual AI − Est AI) / Est AI`, computed only where both figures exist. |
| Without AI (h) | Shown once some item estimates the two models: the sum of `Est. without AI`, the same work done by people alone. |

Aggregates: **median and p90 execution time** across items, **average estimate deviation**, the **average AI deviation** with how many items carry it, plus per-folder and per-month breakdowns (items, median exec, total est → actual). `--csv` writes the raw rows to `docs/work/metrics.csv` for a spreadsheet.

The report runs in **both modes, with or without `crew.json`** — it just reads what the tables contain. What `"metrics": true` gates is the *discipline*: without the guards, nothing certifies the timestamps were real, and the report is only as honest as the tables. Configuration details in [configuration.md](configuration.md).

## Catalog usage

`/crew:metrics catalog` reports how often each role, skill and command was used in the last 30 and 90 days, and which roles went unused, from the per-person opt-in log described in [configuration.md](configuration.md#catalog-usage-telemetry). It is evidence for the CREW role's routing cost test — low use alone never retires a role.

## Verified learning

When a change had to be corrected, record where the failure started:

```
/crew:metrics learning record --kind defect --stage cause --origin stack:backend
```

`kind` is the kind of work and `stage` the step of the `execution` craft where it went wrong. `origin` says what failed: `method` (a crew procedure), `role:<role>`, or `stack:<area>` (the project's stack specification for that area, as declared in `crew.json`). The line keeps the date and those three values; it stays in `.crew/learning.jsonl` on your machine, out of the repository, for 90 days.

| `kind` | Valid `stage` values (the steps of the execution craft) |
|---|---|
| `defect` | `classify`, `context`, `reproduce`, `cause`, `fix`, `verify`, `evidence` |
| `feature` | `classify`, `context`, `criteria`, `design`, `implement`, `test`, `validate`, `evidence` |
| `refactor` | `classify`, `context`, `pin`, `restructure`, `verify`, `evidence` |
| `migration` | `classify`, `context`, `plan-back`, `rehearse`, `verify-data`, `destructive`, `evidence` |

Any other value is refused and nothing is written.

`/crew:metrics learning retro` groups the failures that repeat and says where each fix belongs. A stack failure goes to the project, as a proposal to change its stack specification. A method or role failure goes to crew, as a proposal in the plugin. Add `--eval <result.json>` to count the failing crew runs of a [delivery evaluation](../../evals/delivery/README.md) too. A failure seen once is a note, never a proposal.

A proposal to change crew is accepted with evidence: run the delivery evaluation before and after the change, then

```
/crew:metrics learning compare <before.json> <after.json>
```

The verdict is *incorporable* only if no task got worse for the crew variant in acceptance, in the project's own suite or in interventions. Cost is shown and never decides. The maintainer decides with that output attached.

## By size

Items that carry the optional `Size:` header (trivial, small, standard, large — the rubric lives in the delivery circuit) are also grouped by size, with the average estimate deviation per size, and `--csv` adds a `size` column. That is the evidence that sizing holds: if "small" items keep running 80% over, either the rubric is too generous or the estimates for small work are. Items without a size are grouped as `unsized`.

## Factory mode

When `crew.json` declares a `factory` block ([configuration.md](configuration.md#factory-mode)), the numbers come from factory: estimates are set there, and consumed hours are the time the capture hooks recorded and each person confirmed. `/crew:metrics` then asks factory for the project backlog (the MCP tool `project_backlog`, using your personal token) and prints it as a tree of activities: each requirement, with its milestones, stories and tasks indented below it. Appointments are left out.

| Column | Meaning |
|---|---|
| Code | The activity's code in factory, or its number. |
| Activity | Its title, indented under its parent. |
| Kind | `requirement`, `milestone`, `story` or `task`. |
| Status | `backlog`, `todo`, `in_progress`, `in_review`, `done` or `cancelled`. |
| Original est (h) | The estimate the activity was planned with. |
| Current est (h) | The estimate as it stands today, after any re-estimation. |
| Own consumed (h) | Confirmed person time imputed to that activity itself. Factory does not add the children's hours here, so a requirement whose work lives in its stories shows little or none. |
| Deviation | Shown on activities without children. For finished ones, consumed against the original estimate. For open ones, the current estimate against the original, which shows how far the plan has drifted so far. Positive means more hours than planned. |

Below the tree comes the project summary: **quoted** hours (what the approved cost centers were quoted at), **consumed**, **pending** (current estimate of the open activities), and **forecast** (consumed + pending), with the forecast's deviation against the quoted figure.

The period argument and `--csv` belong to the markdown report; in factory mode the report shows the live backlog. When this machine is not connected, or factory cannot answer (token rejected, missing permission, factory down), the report says so in one line and shows the local markdown report instead.

`/crew:metrics catalog` works the same in factory mode: it reads the local catalog usage log and never asks factory.

## Interpretation

**Lead time vs execution time.** The gap between them is queue time: how long the item sat written-but-not-started. A story with 20 days of lead and 6 hours of exec is a prioritization signal: the work was fast, the wait was long. Execution time is the one to compare against estimates; lead time is the one the requester feels.

**Estimated vs actual, and deviation.** One item's deviation is noise; the *average* deviation is calibration. A team consistently at +40% doesn't have an execution problem, it has an estimation habit — scale future estimates accordingly. Watch the per-folder breakdown too: deviation often concentrates in one kind of work (say, everything under `stories/integrations/`), which tells you where the unknowns live.

**Milestone sizing.** Execution medians tell you what a milestone should weigh. If p90 exec is far above the median, some items balloon: look at whether their milestones were too coarse — milestones that take days hide the moment things went off-plan.

## Assumed limitation

The metric is **wall-clock, end-to-end**. Execution time includes pauses, waits, review round-trips, and interrupted sessions — deliberately. It measures *what a requirement costs from start to done*. Do not read execution hours as effort hours: `Actual hours` is the effort figure, execution time is the calendar figure, and both are useful for different questions. Comparing individuals on wall-clock numbers is a misuse; the dataset is for calibrating the system.

## Downstream decisions

- **Estimation calibration** — the average and per-folder deviation feed directly back into the next estimates written at planning by whoever executes.
- **Milestone sizing** — median/p90 execution time defines what "one milestone" should mean in this project.
- **Spotting systematic bias** — persistent under-estimation in one folder or one month is a signal about the work: hidden complexity, flaky dependencies.
- **Prioritization honesty** — lead-vs-exec gaps show where things wait, which is an input for [the delivery circuit](../../templates/docs/guides/delivery-circuit.md). Starting everything at once shrinks the gap without fixing the wait.
