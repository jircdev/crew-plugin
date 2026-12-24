---
name: planning
description: "How a plan or estimate becomes work items in the repo: standard, AI and person hours, milestones. Load before any plan, estimate, roadmap or breakdown (estimar, planificar, cuántas horas), even when a link or a chat answer is asked for."
---

# Planning — the work-item craft

A plan is work items in the repo. Everything else — a published doc, an artifact link, a chat summary, a slide — is a **view** of those files and links back to them. This skill exists because the opposite happened: a plan was produced as an external doc, in a table shape nobody had defined, and no guard saw it.

The domain decisions inside the plan belong to their owning roles (`SYS` sequences the architecture, `COORD` the delivery, `FA` the stories, `PROD` the priority). This craft governs the **form** and the **sizing method**: where the plan lives, which standard and which principles it follows, what its hours count, and how you prove it.

## 1. Resolve the effective standard before writing a line

The standard is the project's, with the crew template as fallback:

1. **The project's own template wins** — `docs/requirements/README.md` and `docs/stories/README.md`, the fenced block under the template heading. A project that translated or reshaped its template has declared its standard by doing so.
2. **Where the project has none**, the crew template applies (the one `/crew:setup` scaffolds).
3. **Declared deviations** in the `crew:standard` block of `docs/DEVIATIONS.md` are applied on top. Each carries its rationale; honor them, never "fix" them.

Print it instead of remembering it:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/conformance.js" docs/requirements/<plan>/001-x.md
```

The output names the source (project or crew), the header fields, the sections, the exact table columns, and any deviation applied or ignored. Use those columns **verbatim** — the heading `## Estimation` and its column names are what the closure gate reads. These fixed headings stay as they are; the headings you write yourself (the plan README, a summary, a report) state the conclusion of their section, as the `writing` skill asks.

## 2. The project's planning principles come before the plan

A project declares how it plans and sizes work in its own `docs/requirements/README.md`, under a heading that names its planning or estimation principles. `conformance.js` prints the path of that section when it holds at least one principle.

- **Read that section before writing a line.** It carries what this skill cannot know: the project's reference sizes, what its framework already solves, the criteria its owner set. Where it speaks, it wins over this skill.
- **The list grows in the same change.** When the owner defines or corrects a criterion while reviewing a plan, add it to that section, with its date and the plan that prompted it, in the change that fixes the plan. A criterion that stays in the chat is lost for the next plan.
- **No section yet:** plan with section 4, and create the section with the first criterion the owner gives.

## 3. Repo first, view second

- Write the work items as files **first**: `docs/requirements/<plan>/README.md` (context, index, recommended order) plus one `NNN-slug.md` per requirement, or stories under `docs/stories/<feature>/`.
- When the request asks for a link, a doc or an artifact, publish it **after** the files exist, as a summary that names the repo path as its source. Never put estimate tables only in the view: the view may summarize totals; the milestones live in the files.
- A plan that exists only in chat or only in an external doc is a defect, whatever the request's wording.

**Each work item reads on its own.** Whoever takes a work item has only that file, and maybe the plan README, in front of them. They should not need the project history, the chat or the rest of the plan to understand what it solves and why.

- **Every reference is a link with a title.** Another work item, an ADR, a story, a client decision or an open question is named by what it is, linked to where it is explained: `[Cash close and reconciliation](026-cash-close.md)`, `[versioned master data](../../decisions/0010-versioned-masters.md)`. A bare code ("decision 0014", "see 026", "D02", "T01") makes the reader go and look it up. The code may go next to the title, in parentheses, and never in its place. This holds in the `Depends on` and `Blocked` lines, in the body and in the plan README.
- **The context explains instead of pointing.** The `Context` section says, in plain words, what is already settled that this item builds on, what is still open and why this item comes where it does in the plan. Linking a decision does not replace saying what it decided in one sentence.
- **Domain terms get one line the first time.** A term the reader may not know (a fiscal code, an internal system name, an acronym) carries a short explanation or a link to the glossary in each work item that uses it, because each item is read alone.
- **Check before presenting:** read each work item as someone who never saw the plan. A code without a link, a "the pending point" without saying which, or a context that only lists items without saying what they solve gets fixed before the plan is delivered.

## 4. Estimation happens at two levels — respect which one you are at

- **Project level** (a brief, a proposal awaiting go/no-go): rough magnitude only. No milestone breakdown.
- **Planning level** (a work item taken for execution): whoever executes adds the `## Estimation` table — milestones, the two models of each one, closed by a **Total** row — and the `## Verification` table at the same moment. Stories are authored without estimation; an analyst never estimates.
- **Every estimate is two models of the same work, always, without waiting to be asked.** The first is the work **without AI**: what the milestone takes when people do all of it, fixed before deciding who executes. The second is the **agentic** model: the agents do the work and a person answers for it. A plan that shows only one of the two is incomplete.
- **Each milestone shows three figures.** `Est. without AI` is the first model. The agentic model takes two columns, because its hours are of two kinds: `Est. agentic: AI` is the agents' processing time (`0` when the milestone has no agent work) and `Est. agentic: person` is the person's time in that model, which is the review of what the agents built plus the hours only a person can do (a meeting, a decision with the client, a test on real hardware).
- **Human review belongs to the agentic model.** It has no row of its own: its hours go in `Est. agentic: person` of the task it reviews, and the row's `Notes` say what the person tries. It never adds to `Est. without AI`, since in that model a person built the thing and there is no agent work to review. A milestone only a person can do (a kickoff meeting) carries the same hours in `Est. without AI` and in `Est. agentic: person`, with `0` of AI. In a repository connected to factory, review closes with the task and never keeps one open (`task-closure` skill).
- **Human review is validating behavior.** The person tries what the agents built and confirms it does what was asked; the agents' automated tests are read as part of that and stay as they are. A login takes about 8 hours to build from scratch, and validating it means walking its flows in a browser, which takes minutes. 
- **Every figure is reasoned from what the task implies.** Picture the work being done and time it: what gets built or checked, by whom, with what material. A figure carried over from another row, from a ratio or from a per-task constant fails that test, whatever its size. This holds for the three columns: `Est. without AI` is the time people need to do the task by hand, `Est. agentic: AI` is the agents' processing time for it, and `Est. agentic: person` follows the rules below.
- **Estimate from the inventory.** Every row names the concrete units it changes, counted in the code: queries, files, routes, screens, tables. The count goes in its `Notes` ("the tenant filter in 14 queries across 6 files"). `Est. without AI` comes from reasoning how long each unit takes, telling apart the repetitive units (the same filter in N queries: time one, then what changes across the rest) from the units that need their own judgment. A figure set per category, or with a margin on top, has skipped this step.
- **AI time is estimated on its own.** `Est. agentic: AI` comes from what the agent does in that row: how much it reads, how much it writes, how many test iterations it runs and how long the suite takes each time. It is never derived as a fraction of `Est. without AI`. `conformance.js --check` prints a notice, without blocking, when one rounded AI-to-without-AI ratio holds in more than half of the rows (at least four rows carrying both figures) of a work item, or of the whole plan when it checks several work items together.
- **Calibrate with what was recorded.** Before delivering a plan in a repository connected to factory (`crew.json` declares `factory`), look up with the factory MCP the actual hours of similar finished tasks and contrast them with the plan's figures. The plan writes down that comparison, or that there was no data, in a line under `## Estimation` of each work item or in the plan's README.
- **A critical review comes before delivery.** Before an estimated plan is presented, you reread it looking for copied figures, repeated ratios, margins without a reason and rows without an inventory. The plan is corrected before the person sees it. When the person objects to a figure, review the evidence: hold the figure when it is grounded, or correct it and say which evidence changed it. A figure only goes down because of evidence; an objection alone leaves it where it is.
- **The person in charge of the project reviews the estimate, always.** A plan is a proposal until that person has gone over `Est. without AI`; you never treat silence, or a yes to something else, as that review.
  - **Make it reviewable.** Show, in the person's language, one short list per work item: each milestone by its title, what it includes, the units counted and its hours without AI. Then name the points to look at first: the largest figures, the ones with the least evidence, and what the plan leaves out. Ask what they would change.
  - **Record it.** A dated line in `## Changes` keeps who reviewed, the figure proposed and the figure that stayed, and why it changed: "2026-12-24: estimate reviewed by <person>: 42 h → 36 h without AI; the export reuses the existing screen". When nothing changed, the two figures are the same. A later change of scope that moves the hours gets its own line.
  - **What it is for.** The figure without AI is a reference for budgeting and for study. The real cost is what was recorded: the person's hours, the agents' hours and the meetings. The estimate is never adjusted afterwards to match it, and it never rates a person.
  - `Ready` comes after that line. `conformance.js --check` prints a notice, without blocking, for an estimated item in `Ready` or `In progress` without it.
- **The plan ends in local.** An implementation plan closes with everything working and tested on the development machine, the human test included. Deploys to any environment, store submissions and moves to production stay outside the plan: each is a task of its own, with its own yes from the person. At most, the plan names them in one line as out of scope.
- **Person time is an action, timed.** Every row with person time says in its `Notes`, in one sentence, what the person concretely does and its minutes: which screen or state they look at, which flow they walk and on which device, what they decide and from what material, what they confirm and where. Reason the minutes as if timing yourself doing that action. A row whose behavior an automated test covers completely gets `0`, and its Notes name the test.
- **Typical minutes help calibrate, and the real action overrides them.** When a row departs from these figures, its Notes say why:
  - looking at a screen or a state: about 5;
  - walking a flow in a local browser: 10–15;
  - a flow on real phones, both operating systems: 20–30;
  - deciding on a list or a capture the agent prepared: about 5;
  - confirming something in an external console: about 10;
  - reading the summary of the automated tests: about 5, once per requirement;
  - steps with a real provider or store: 30–60, with third-party waits left out as calendar time;
  - a security sign-off: by its real scope, which the Notes describe.
- **Setup is counted once.** Preparing devices, data or access counts once per validation session of a requirement, in the first row that uses it, and that row's Notes say what is prepared.
- **Minutes add up per requirement.** Sum the person minutes of the requirement and round up to the next 5 minutes, with at least 10 minutes per validation session; the minutes the rounding adds go to the row that carries the setup, so the Total still sums the column. The column stays in hours derived from those minutes (25 minutes is `0.42`), and the minutes stay in Notes.
- **Real human work keeps its real time.** Adversarial testing, an end-to-end walkthrough on devices, a store submission or a rehearsal on a copy of the database takes what it takes. Its figure is reasoned like any other row and carries its full duration.
- **What the person tries is written as a guide in the work item.** Every behavior the person tries in their agentic time is a `manual` row of `## Verification`, and the work item carries a `## Human test` section (`## Prueba humana` in a Spanish project) with one entry per manual row, under a `###` heading that repeats the row's scenario name. Each entry gives the **setup** (the data, test accounts and devices, and where they come from; a secret is named by where the project keeps it, never written in the file), the numbered **steps** the person follows, and the **expected** result that confirms it works, as something the person can see. The Notes of the estimation row stay one sentence; the guide is this section. It is written at planning, with the estimation and verification tables, and the agent shows it to the person when its part ends (`task-closure` skill).
- `conformance.js --check` prints a notice, without blocking, for each row with person time whose Notes give no minutes for what the person does, for each `manual` Verification row without its entry in `## Human test`, and for a repeated AI-to-without-AI ratio.
- **One row per task, and each row says what it involves.** A milestone is a piece of work someone can picture and check: "Message format between cashier and cloud", never a bucket like "Development" or "Tests" that sums several tasks. Its `Notes` say in plain words what it builds or proves, what it includes, and anything that makes it heavier than it looks. A reviewer reading only the table must be able to tell whether each figure is reasonable, whether the task should be split, and whether it is well defined. A row whose name is jargon or whose hours hide several tasks gets split or explained before the plan is delivered.
- **Totals read per model.** The **Total** row sums every hours column (the three estimates, `Actual hours`, `Actual AI hours`). Wherever the plan is summarized (the plan README, a published view, the chat) the totals come as two models: "without AI, 270 hours; agentic, 61 of AI and 58 of a person". AI hours and person hours stay as two figures, because they are not the same kind of hour.
- **Each actual has its estimate.** `Actual hours` is the person's time and is contrasted with `Est. agentic: person`; `Actual AI hours` with `Est. agentic: AI`. When a milestone ends up done without agents, its actual is contrasted with `Est. without AI`, and its Notes say so.
- During execution, `Started` and `Finished` are written **in real time**, with a timezone offset, when the milestone begins and the moment it closes. Never reconstructed. `Actual hours` is the person's time; `Actual AI hours` comes from a capture (factory, the harness's session log) — write `—` when nothing measured it, since a figure typed from memory loses its value as evidence.
- When the project's own template still carries the crew columns of an earlier version (`Est. hours | Est. AI hours` with a Human review row, or the table without AI columns), those columns were retired in 1.10.0: work items are checked against the current columns, conformance prints a notice asking for the template to be updated, and the seal names it. Write the current columns. When the project's template is its own shape (translated, reshaped) without the three figures, the template wins: still estimate the two models, write the missing figures in Notes (`AI est. X h`, `person with agents Y h`), and name the gap in the seal.

## 5. What the hours count

These apply in every project; the project's own principles refine them.

- **The data model of the whole plan is its first milestone.** The entities of every work item are defined together, at the start, and reviewed against the full entity-relationship picture, including what already exists. A plan that spreads new tables across its work items gets regrouped before it is estimated.
- **Estimate on top of what already exists.** Before putting hours, read what the project's framework and codebase already solve: the stack specifications declared in `crew.json`, any capability inventory the project keeps, the code itself. The work item names the piece it reuses. A second way of doing something the project already does is a defect of the plan.
- **One integrated estimate.** When several roles are consulted, whoever writes the plan integrates a single estimate and checks it against the project's reference sizes. Adding up each role's hours inflates the total, because each one counts its part from zero.
- **Ceremony is sized once.** Tests, guides, help text and the person's review are sized in proportion to the change. The same set of milestones copied into every work item inflates the plan.
- **Hours go to what is specific.** A milestone above the project's reference sizes names in `Notes` the rule that makes this work different. Where the project declares no reference sizes, the longest milestones carry that note all the same.
- **Verify before presenting.** Whatever can be checked by reading the repository and its installed dependencies is checked before the plan is delivered. What stays as a risk needs production, a third party or a decision of the owner, and says which.

## 6. In a repository linked to factory, the commit loads the plan

When `crew.json` declares `factory`, a requirement reaches factory by being committed: a step of the commit hook loads the file with its milestones, the figure without AI and the agents' hours of each one, and its plan status (factory has no field yet for the person hours of the agentic model, which stay in the file), and writes the `**Factory activity:**` link into the header. Loading it is nobody's task to remember, so plan for the flow:

- **Commit the requirement when it is written**, with `Status: Draft`. Factory holds it as a proposed plan from that commit on.
- **The person's approval is the move to `Ready`,** once the review of the estimate is recorded (section 4). Change the header when they approve, and commit: factory moves the plan to approved. `Ready` is written on the person's word, never on your own judgment.
- **Leave the `**Factory activity:**` line to the commit.** Call `upsert_requirement` by hand only when the commit step is unavailable, and say so.
- **Name the cost center when it is not the repository's default** (`factory.subcenter` in `crew.json`), with a `**Subcenter:**` header line.
- **A plan the client has not approved stays in the repository.** The estimate of a prospect, or of an addition still being quoted, carries `- **Factory:** skip` until its cost center exists and is approved. Never create a cost center for it, and never load it into a cost center in draft: a cost center is what the client already accepted.
- **A sensitive subject stays out**: a requirement about a person, pay, health, hiring or a security incident carries `- **Factory:** skip`. Ask the person before the first commit when you are unsure.
- **A stopped commit names its reason.** Fix what factory refused or have the person sign in (`/crew:factory login`), and commit again with the hook in place.

## 7. Delegating to subagents

When you ask a role to estimate or draft work items, give it **the path of the standard** (or the `conformance.js` output) — and the path of the project's planning principles when it has them, never a table format of your own. Ask each role for its judgment of the work; the hours you publish are the integrated estimate of section 5. A role that receives a format contradicting the effective standard applies the standard and reports the requested deviation.

## 8. When the project has no delivery circuit

In `solo` mode, or when the project has no `docs/requirements/` or `docs/stories/`, do not scaffold ceremony on your own. Say what is missing and ask where the plan should live before creating structure. The answer is the project's to give.

## 9. Seal

End with one line: which standard was applied (project template at `<path>`, crew template, or deviation N of `docs/DEVIATIONS.md`), which planning principles were read (the project's section, or section 5 alone), what was checked (`conformance.js --check` on each file, the reuse verified in the repository), and what stayed unverified.
