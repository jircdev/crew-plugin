# Changelog

All notable changes to the crew plugin. Format: [Keep a Changelog](https://keepachangelog.com).

## [Unreleased]

### Changed

- **The documentation describes crew as it is today.** Installing in Codex uses `codex plugin add` ([compatibility guide](docs/en/compatibility.md#install-in-codex)), factory projects work against factory's production environment ([factory guide](docs/en/factory.md#factory-instance)), and the roles, usage and contributing guides match the current catalog, crafts and hooks.

### Removed

- **Guides that had served their purpose**: the optional migration guides 0.21, 0.22 and 0.26 to 0.31, and the comparison with ECC. The [1.0 setup guide](docs/en/upgrade-1.0.md) covers an upgrade from any of those versions, and the old pages stay readable in the [1.11.0 tag](https://github.com/jircdev/crew-plugin/tree/v1.11.0/docs/en).

### Fixed

- **`SHA256SUMS` can be checked on every system** ([`scripts/build-release.py`](scripts/build-release.py)): a release built on Windows wrote line endings that made `sha256sum -c` fail.

## [1.11.0] — 2026-12-24

We have been testing crew with the new models, and with them its structure gets simpler.

### Changed

- **Each session loads less text**, and each role carries only what is its own. What the roles share is written once in [`standards/role-context.md`](standards/role-context.md). Roles run on the model of the conversation.
- **Roles answer when a person or a plan calls them.** The agent does the rest of the work itself.
- **The procedure for code changes runs when the person asks for it** (`/crew:execution`). Its security checks now load in every session.
- **AI time and person time are two figures from the start of the session**, each with its source: a capture for the first, the person for the second.
- **Asking to check the real data is permission to read it.** Writing to production, and reading it when nobody asked, still wait for the person's yes.
- **The person in charge of the project reviews the hours without AI of every plan** before it is approved ([metrics guide](docs/en/metrics.md#who-reviews-the-estimate)). The agent shows the plan ready to review, and a line in the plan keeps who reviewed it and what changed.
- **The notice about a change that reaches another area** asks the person only for decisions nobody made; the rest is named in the report.
- **Before creating an activity at closing, the agent searches for the one that already exists** ([`skills/task-closure/SKILL.md`](skills/task-closure/SKILL.md), step 3; the [factory guide](docs/en/factory.md)). It shows the person the candidates and offers to reopen a closed one.

### Added

- **Crew for Antigravity** ([`integrations/antigravity/`](integrations/antigravity/README.md)): `scripts/package-antigravity.js` builds the plugin for Google's models.
- **The delivery evaluation has more and harder tasks** ([`evals/delivery/`](evals/delivery/README.md)), reports the fixed weight of the plugin, and joins partial results with `eval-delivery.js merge`.

### Fixed

- **The evaluated agent no longer sees the connectors of the person's Claude account** ([`scripts/lib/eval-claude.js`](scripts/lib/eval-claude.js)), nor the settings of the session that launched it.

### Removed

- **The twelve aliases retired in 0.21** (`CA`, `COMM`, `DX`, `INFRA`, `INST`, `LEA`, `MOD`, `PERF`, `REL`, `SC`, `VIS`, `WEB`). The [roles guide](docs/en/roles.md) names the successor of each one.

## [1.10.0] — 2026-12-10

Estimates are reasoned from what each task implies, and the estimation tables of earlier versions are retired. The person figure of the agentic model is reasoned from what the person does. Two real plans (a multitenant migration and a multitenant closure) took the phrase "around one hour per development task" as an anchor and put 0.25 to 1.5 hours on every row, whatever the person did: 1.5 hours to review an entry screen that takes 15 minutes to look at, half an hour to approve a list of 15 files the agent had already classified. Re-estimated row by row, one plan went from 150 to 25.4 person hours and the other from 52 to 24. The owner asked on 2026-12-08 for a rule that makes the estimate reasoned and close to the real task.

### Changed

- **Every figure is reasoned from what the task implies** in the `planning` skill ([`skills/planning/SKILL.md`](skills/planning/SKILL.md), section 4), the requirement template, the scaffolded `docs/AGENTS.md`, the estimation paragraph of every role and the [metrics guide](docs/en/metrics.md) in both languages. The one-hour anchor is gone. Each row with person time says in its Notes, in one sentence, what the person concretely does (the screen they look at, the flow they walk and on which device, what they decide and from what material, what they confirm and where) and its minutes, timed as if doing it yourself; a row an automated test covers completely gets `0`. Typical minutes help calibrate and the real action overrides them: about 5 to look at a screen or a state, 10–15 to walk a flow in a local browser, 20–30 for a flow on real phones of both operating systems, about 5 to decide on a list or capture the agent prepared, about 10 to confirm something in an external console, about 5 to read the automated test summary once per requirement, 30–60 for real provider or store steps without third-party waits, and a security sign-off by its real scope. Setup counts once per validation session, in the first row that uses it. The requirement's person minutes round up to the next 5, at least 10 per validation session; the column stays in hours. Real human work, such as adversarial testing, device walkthroughs, store submissions or rehearsals on a database copy, keeps its full duration. The same standard applies to `Est. without AI` and `Est. agentic: AI`.
- **A notice for person time without its action** ([`scripts/conformance.js`](scripts/conformance.js), [`hooks/lib/estimation.js`](hooks/lib/estimation.js)): `--check` prints a notice for each row with person time whose Notes give no minutes for what the person does. It leaves the exit code as it was, and the closing gate keeps checking only the table's shape.
- **A task created at closing is assigned to the person executing the work** ([`skills/task-closure/SKILL.md`](skills/task-closure/SKILL.md), step 3; the commit notice in [`hooks/nudge-closure.js`](hooks/nudge-closure.js); the [factory guide](docs/en/factory.md) in both languages). When no factory activity existed for the session's work, the task the agent creates on the person's yes used to go without assignee; it now goes to the person the agent acts for. In factory's `create_activity`, omitting `assigneePersonId` already makes that person the assignee. It still stays out of their Inicio unless they ask for it there (no `listOnHome`). The owner set this standard on 2026-12-08: the default assignee is whoever executes the task.
- **Factory's cost centers are named as factory names them** ([`skills/task-closure/SKILL.md`](skills/task-closure/SKILL.md), step 3; the commit notice in [`hooks/nudge-closure.js`](hooks/nudge-closure.js); the [factory guide](docs/en/factory.md) and the [metrics guide](docs/en/metrics.md) in both languages). Factory renamed «paquete» to «centro de costo» on 2026-11-26, and a child cost center is a «subcentro». The closing step and its example still said "package", and agents repeated it as «paquete» in Spanish. The owner corrected it again on 2026-12-09.
- **A plan the client has not approved stays in the repository** ([`skills/planning/SKILL.md`](skills/planning/SKILL.md), section 6). The estimate of a prospect, or of an addition still being quoted, carries `- **Factory:** skip` until its cost center exists and is approved; the agent never creates a cost center for it or loads it into one in draft. An agent had proposed loading a prospect's plan as an unapproved cost center, and the owner set this rule on 2026-12-09.
- Existing plans keep their figures. A draft plan is re-estimated under the new rule only when its owner asks; consumer projects have nothing to change, so this adds no `migrations.json` row (the contributing guide adds one only when a consumer must act).

### Added

- **The human test is a guide in the work item** ([`skills/planning/SKILL.md`](skills/planning/SKILL.md), section 4; the requirement and story templates; the [metrics guide](docs/en/metrics.md) in both languages). Each behavior the person tries in their agentic time is a `manual` row of `## Verification` with its entry in a `## Human test` section (`## Prueba humana` in Spanish): a `###` heading with the scenario name, the setup (data, test accounts, devices; secrets named by where they are kept), the numbered steps and the expected result. The section is not part of the required shape. `conformance.js --check` prints a notice, without blocking, for a manual row without its entry or with one that lacks steps or an expected result ([`hooks/lib/human-test.js`](hooks/lib/human-test.js)).
- **Estimates start from the inventory, and the AI figure is estimated on its own** ([`skills/planning/SKILL.md`](skills/planning/SKILL.md), section 4; the requirement template, the scaffolded `docs/AGENTS.md`, every role and the [metrics guide](docs/en/metrics.md) in both languages). Two real plans showed the AI figure computed with a coefficient: in one, 80 of 109 rows carried exactly 1/4, 1/5 or 1/6 of the hours without AI; in the other, 19 of 43 rows carried 1/5. Their hours without AI were set per category with a margin, the totals dropped from 150 to 47 and then 25 hours each time the owner objected, with no new evidence, and the plan included deploys. Five rules, approved by the owner on 2026-12-08: each row counts in its Notes the units it changes in the code, and `Est. without AI` is reasoned from them; `Est. agentic: AI` comes from what the agent reads, writes and runs; in a repository connected to factory, the plan is contrasted with the actual hours of similar tasks; before delivery, a second agent with the `qa-test-architect` lens reviews the plan, and a figure the person objects to is held when grounded or corrected naming the evidence; the plan ends with everything working and tested in local, and deploys are tasks of their own. `conformance.js --check` prints a notice, without blocking, when one rounded ratio between the AI figure and the figure without AI holds in more than half of the rows (at least four) of a work item, or of the whole set it checks ([`hooks/lib/estimation.js`](hooks/lib/estimation.js)).
- **The agent asks for the human test before closing** ([`skills/task-closure/SKILL.md`](skills/task-closure/SKILL.md), *Ask for the human test*; [`skills/execution/SKILL.md`](skills/execution/SKILL.md), section 3; the commit notice in [`hooks/nudge-closure.js`](hooks/nudge-closure.js)). When the agents' part ends, the agent shows the person the setup, steps and expected result of each entry and waits. A confirmation is recorded in `## Changes` as a validation; a failure is a defect to fix; a test the person marks pending keeps the item `Delivered`, with a dated line and a `Pendiente:` mention, and the closure check keeps listing it. A work item is reported closed only after the person confirms its human test or marks it pending.

### Removed

- **The estimation tables of earlier versions are retired**, as 1.9.0 announced ([`hooks/lib/standards.js`](hooks/lib/standards.js), [`hooks/lib/shape.js`](hooks/lib/shape.js), [`hooks/guard-estimation.js`](hooks/guard-estimation.js), [`scripts/conformance.js`](scripts/conformance.js)). The single-model table (`Est. hours | Est. AI hours` with a Human review row, 1.8 and earlier) and the table without AI columns no longer stand for the current one:
  - A work item written on them deviates from the standard. The message names the retired shape and how to move it: `Est. hours` becomes `Est. without AI`, `Est. AI hours` becomes `Est. agentic: AI`, and the Human review hours go to `Est. agentic: person` of the tasks they review.
  - A work item on them no longer closes. The closing gate refuses with the same instructions. In factory mode the gate asks for the factory link instead, so closing there is unaffected.
  - An item already written on them stays editable. The shape guard judges only what an edit adds, as before.
  - A project template still on one of them gives way to the current columns. Those columns were crew's, never the project's own decision. `conformance.js` prints a notice asking for the template to be updated. A column set the project declares in `docs/DEVIATIONS.md` with its rationale stays the project's decision.
  - The readers keep reading them ([`hooks/lib/estimation.js`](hooks/lib/estimation.js)). `/crew:metrics`, the timestamp guard and the factory sync read closed items with their figures, as written.
  - `migrations.json` marks this version as required: open work items on the retired tables, and a project template on them, need to move.

## [1.9.0] — 2026-12-06

Every estimate shows two models of the same work, and the headings of a document state its conclusions. Both came from the owner's review of a real estimated plan on 2026-12-06. Its table read 286 person hours and 61 AI hours, with the human review of the agents' work added to the hours of a job done without agents. Its headings ("Supuestos", "Estimación", "Qué entra y qué queda fuera") named topics and left the reader to find the answer in the body.

### Added

- **Estimation in two models** in the `planning` skill ([`skills/planning/SKILL.md`](skills/planning/SKILL.md), section 4), the requirement template and the scaffolded `docs/AGENTS.md`. The first model is the work **without AI**, done by people alone. The second is **agentic**: the agents' time, plus the person's time reviewing that work, plus the hours only a person can do, such as a meeting. Each milestone shows three figures in the columns `Est. without AI | Est. agentic: AI | Est. agentic: person`, and the **Total** row gives the totals per model ("without AI, 270 hours; agentic, 61 of AI and 58 of a person"). `Actual hours` is contrasted with the agentic person hours and `Actual AI hours` with the agentic AI hours.
- **Human review belongs to the agentic model.** The `Human review` row is gone from the template: the review hours go in `Est. agentic: person` of the task they review, with Notes saying what the person tries, and they never add to the figure without AI. They are still sized by the behaviors to try, never as a percentage.
- **Headings state the conclusion** in the `writing` skill ([`skills/writing/SKILL.md`](skills/writing/SKILL.md), Voice → Format). In a document that reports, proposes or decides (a plan, an estimate, a report, a brief, a proposal, the README of a plan), the title and each section heading say what the section concludes, with its figure when there is one: "Estimación" becomes "Sin IA son 270 horas; con agentes, 61 de IA y 58 de persona". Two kinds of heading keep a short topic label in sentence case: the fixed template headings that hooks read (`## Estimation`, `## Verification`, `## Changes`), and reference documentation, where the reader looks up a topic. The session baseline and every role's Human voice paragraph carry the one-line version. This replaces the topic-label rule written earlier in this cycle and never published, which asked for one-to-three-word labels everywhere.
- **Closing gate for the third figure** ([`hooks/guard-estimation.js`](hooks/guard-estimation.js)): a table on the two models closes only with `Est. agentic: person` answered in every milestone and in the Total (`0` when a milestone has none).
- **`/crew:metrics` on two-model tables** ([`scripts/metrics.js`](scripts/metrics.js)): `Est (h)` and the deviation use the agentic person hours, the figure the person's actual is contrasted with, and a `Without AI (h)` column shows the other model. The CSV gains `est_without_ai_hours` as its last column.

- **Self-contained work items** in the `planning` skill ([`skills/planning/SKILL.md`](skills/planning/SKILL.md), section 3). Each work item has to read on its own: every reference to another work item, ADR, story or client decision is a link with its title, never a bare code ("decision 0014", "D02", "see 026"); the context says what is settled, what is open and why the item comes now; domain terms get one line the first time in each item. The requirement and story templates ask for `Depends on` as titled links and for a context readable without the project history. It came from a parallel estimate whose first block opened with "decision 0014 leaves the wrapper (T01) and the language (T02) pending", which no one outside the project history could follow.

- **One estimation row per task** in the `planning` skill (section 4) and the requirement template. A milestone is a task someone can picture and check, never a "Development" or "Tests" bucket, and its Notes say in plain words what it builds or proves. It came from the same estimate, where a block showed 72 hours of development and 16 agent hours in one row, and a task named "sync protocol envelope" that nobody outside the technical team could judge.

- **Human review sized by the behaviors to try** in the `planning` skill (section 4) and the requirement template. Human review of agent work is validating behavior: the person tries what the agents built and checks it does what was asked. Its hours come from what there is to try, estimated per development task with Notes that say what the person tries, never from a percentage of the hours without AI; when unsure, the planner consults `qa-test-architect`. It came from the same estimate, which put human review at 20 % of the person-pace hours and gave 16 hours to validating a handful of message formats; building a login takes about 8 hours and validating it about one.

### Changed

- **The earlier estimation tables keep conforming and closing until 1.10.0.** A work item or a project template on `Milestone | Est. hours | Est. AI hours | Started | Finished | Actual hours | Actual AI hours | Notes` with its Human review row (1.8 and earlier), or on the six columns without AI, passes the shape guard and the closing gate as before. `conformance.js` prints a notice with the two-model columns, and `--check` marks the file as deprecated and says how to move it: `Est. hours` becomes `Est. without AI`, `Est. AI hours` becomes `Est. agentic: AI`, and the Human review hours are spread into `Est. agentic: person` of the tasks they review. The table without AI columns was due to be retired in this version; it gets one more, and both earlier shapes go together in 1.10.0.
- **The estimation reader knows the three estimate columns by name** ([`hooks/lib/estimation.js`](hooks/lib/estimation.js)), in English and Spanish (`Est. sin IA`, `Est. agéntica: IA`, `Est. agéntica: persona`). On an earlier table `Est. hours` is read as before.
- **Factory receives the same two fields.** At commit, a two-model table sends `Est. without AI` as `estimatedHours` and `Est. agentic: AI` as `estimatedAiHours`. The person hours of the agentic model have no field in factory yet and stay in the file; until factory adds one, it compares the person's consumed hours with the figure without AI.

- **Templates keep topic labels.** The work-log entry format is now `Change / Motive / Approach / Promoted knowledge / Follow-ups`, and the work-log reminder names it. Descriptive headings in the scaffolded docs (`docs/AGENTS.md`, `MAINTAINING.md`, briefs, decisions, design, as-is, the delivery circuit and testing guides in both languages) became topic labels; "Chaining policy" keeps its name, so `§ Chaining policy` references still resolve. Existing projects keep their copies until they choose to refresh them.
- **The plugin's own docs are reference documentation and use topic labels.** About 180 headings in `README.md`, `docs/en`, `docs/es` and the `evals` READMEs became topic labels ("Summary", "Unchanged", "Visible effects" in every migration guide; "Lookup", "Captured data", "Interpretation" elsewhere), with both languages kept parallel. Every link to a renamed section was updated and all section links in the repository resolve. Quoted guard messages in `enforcement.md` keep their literal text so they stay searchable.
- The same pass renamed descriptive headings in the `design` and `task-closure` skills, the findings and configuration-interview standards, and the roles' chat section (now "Chat replies"). The `design` modes moved their one-line purpose into each mode's first sentence.

### Fixed

- **Waits on the agent's own background work are agent time** ([`hooks/lib/notice-prompt.js`](hooks/lib/notice-prompt.js), [`hooks/lib/activity-rules.js`](hooks/lib/activity-rules.js)). Live capture took every prompt as typed by the person, so when the agent ended its turn with a command, subagent, side session or CI watch running, the wait until the notice came out as person time (its first 15 minutes) and the notice's turn as a person prompt. A prompt made only of harness notices is now an agent turn, and when a notice reports work the session was waiting on, the stretch since the previous answer is agent time, up to 2 hours. The rebuild from transcripts applies the same rule. It came from a release on 2026-12-04 that capture split as 3.8 h of person time and 1.3 h of agent time; the rebuild of that session gives 1.0 h and 4.5 h. [Rebuilding a day live capture got wrong](docs/en/factory.md#rebuilding-a-day-live-capture-got-wrong) explains how to get a past day's figures.

## [1.8.0] — 2026-12-03

Open work is read from the files before a session is reported closed or archived. On 2026-12-02 eight factory sessions were archived in bulk as closed because they were idle, while they still held an unrun production step, an approved plan not yet built, a delivery waiting for validation and an uncommitted work log. The same audit found the work-in-progress notice reporting 8 open milestones of which 7 were false, and missing most deliveries written as `Entregado`.

### Fixed

- **The Estimation reader stops at the end of the first table** ([`hooks/lib/standards.js`](hooks/lib/standards.js)): a second table in the same section, such as an "options outside the total" table, was read as milestones. On a copy of factory's `docs/requirements/` the open milestones go from 9 to 2, both real.
- **Columns are matched by their header name** ([`hooks/lib/estimation.js`](hooks/lib/estimation.js)): a column the header does not name (Started, Finished, the hours) is a column the table does not carry. Only the row label falls back to the first column. Spanish headers (Hito, Inicio, Fin, Horas reales) read as before.
- **A Total row with Started and no Finished is reported** as an open milestone.
- **Delivered has every spelling** ([`hooks/lib/work-status.js`](hooks/lib/work-status.js)): `Delivered — …`, `Delivered (…)`, `Entregado`, `Entregada` and `Entregado en …` read as delivered and awaiting validation, until a dated line of `## Changes` records the validation. On factory's copy the awaiting items go from 9 to 109.
- **`Cerrado` closes like `Cerrada`** in the immutability guard, the estimation gate at closing and `/crew:metrics`: a work item whose status reads `Cerrado el …` is frozen and counted as closed.
- **A status line that carries notes keeps its state at commit** ([`scripts/lib/requirement-payload.js`](scripts/lib/requirement-payload.js)): `Entregado en dev (…)`, `Cerrado el … por …` or `In progress. …` reach factory as delivered, closed and in progress; before, factory kept the state it had.

### Added

- **Closure check** ([`scripts/closure-check.js`](scripts/closure-check.js)): over the work items and files a session touched (`--files`, `--transcript`) it lists milestones with Started and no Finished, items Delivered with no validation in `## Changes`, files the session wrote that are not committed, and the last report's unanswered question. It ends with a `Pending:` / `Pendiente:` line for the closing report. `--session` leaves a receipt and `--decided` records the person's decision.
- **Archive guard** ([`hooks/guard-archive.js`](hooks/guard-archive.js), PreToolUse on `archive_session`): an agent's archive of a session is refused until the closure check from the last 12 hours is clean or carries the person's decision. For `self` the guard runs the check itself. Archives made from the app's own menu pass through no hook.
- **Status vocabulary documented** in the requirement and story templates and the delivery circuit: `Draft`, `Ready`, `In progress`, `Delivered`, `Closed` in the header, with branch, dates and notes in `## Changes`. The `task-closure` skill runs the check before any closing report or archive, in every repository.

### Changed

- An Estimation table whose header names none of a field's columns no longer lends that field a cell by position. A project with headers in another language than English or Spanish now sees the closing gate ask for Started, Finished and the hours; renaming the header to the template's words answers it.

## [1.7.0] — 2026-11-26

Requirements reach factory at the commit that carries them, with no agent having to remember the load. Captured time survives a refused token and says so, and agent work in turns the person did not type counts.

A token factory stops accepting no longer loses time in silence. On 2026-11-15 a 401 deleted the local queue and paused capture; for four days nothing reached factory and the only sign was one line at session start. That night the factory and jad repositories moved from factory dev to prod, and a token sent to the factory that did not issue it gets the same 401 "unknown token" as a revoked one.

### Fixed

- **A 401 keeps the time** ([`hooks/lib/activity-queue.js`](hooks/lib/activity-queue.js)): the queue and session state stay, capture keeps recording locally (bounded by the 45 days), and the next login of the same person on the same factory sends it, the path an expired token already had. Only `logout`, or a login factory confirms is someone else, deletes it. The rejected token is tried again once an hour, so a refusal that was factory's own mistake heals without a login.
- **A token goes only to the factory that issued it** ([`hooks/lib/factory.js`](hooks/lib/factory.js)): a repository pointing at another factory (dev against a prod token) captures nothing and says why at session start, and its sends never reach the other server.
- **Worktrees belong to their repository** ([`hooks/lib/main-checkout.js`](hooks/lib/main-checkout.js)): a git worktree, under `.claude/worktrees/` or anywhere else, takes its factory link from the same folder of the main checkout, read from git's own files. Its copy of `crew.json`, cut from an older branch, could point at factory dev and another project. Backfill counts worktree sessions for the repository, and running it from a worktree rebuilds the main repository; before, every worktree with its own `crew.json` was left out as a separate project.
- **Agent work you did not type counts as agent time** ([`scripts/lib/transcripts.js`](scripts/lib/transcripts.js), [`hooks/lib/activity-rules.js`](hooks/lib/activity-rules.js)): in a backfill, a turn opened by the brief of a session another of the person's sessions started, by a message from one of their sessions, or by a task notification adds agent time, with no person time before it (the new `AgentTurn` event). Before, those turns added nothing, so a session driven from another session counted zero. On jad's 2026-11-16 transcripts the agent time goes from 1.8 h to 8.3 h. Turns opened by a schedule, the SDK or the system still add nothing.
- **A long turn of the person counts its first 15 minutes** ([`hooks/lib/activity-rules.js`](hooks/lib/activity-rules.js)): when the gap between the end of a reply and the person's next prompt passes 15 minutes, the first 15 count as their time (reading, reviewing) and the rest as a break; before, the whole gap counted zero. It applies to live capture and backfill alike, and only before a prompt the person typed. A silence inside a reply that backfill cuts out still adds neither agent nor person time.
- **The 401 reason is logged**: `errors.log` records factory's own reason phrase (unknown or revoked, owner inactive, invalidated by a credential change), from a fixed list, so the next incident can be told apart.

### Added

- **The alert repeats on every prompt** ([`hooks/capture-activity.js`](hooks/capture-activity.js), UserPromptSubmit) while a refused or expired token holds time on the machine, saying how much work waits (clock time, overlaps counted once). It reaches the agent as context too, so it offers to run `/crew:factory login` for the person; the `factory` command describes that offer.
- **One desktop notification per problem** ([`hooks/lib/desktop-notice.js`](hooks/lib/desktop-notice.js)): Windows toast, macOS notification or `notify-send`, detached and best effort; `CREW_NOTIFY=off` turns it off. It fires again only after the problem was fixed and came back.

- **Planning principles, the project's and the common ones** ([`skills/planning/SKILL.md`](skills/planning/SKILL.md)): a project declares how it plans and sizes work in a section of its `docs/requirements/README.md`; the `planning` skill reads it before writing, and adds each criterion the owner defines while reviewing a plan, dated, in the same change. The skill also gains the method every project shares: the data model of the whole plan as its first milestone, estimating on top of what the framework and the codebase already solve and naming the reused piece, one integrated estimate when several roles are consulted, ceremony sized once, a note on any milestone above the project's reference sizes, and verifying in the repository before presenting. It comes from a factory plan first estimated at 272 person hours and re-estimated at 105 (2026-11-25). Reference sizes and stack knowledge stay in each project.
- **`conformance.js` and `/crew:doctor standard <path>` print where those principles are** ([`scripts/conformance.js`](scripts/conformance.js)), once the section holds at least one. The scaffolded [`docs/requirements/README.md`](templates/docs/requirements/README.md) ships the section empty; an existing project adds the heading by hand.

- **Requirements load into factory at commit** ([`scripts/sync-requirements.js`](scripts/sync-requirements.js)): in a repository linked to factory, committing a `docs/requirements/<plan>/NNN-*.md` file loads or updates it as a factory requirement, with its milestones, both estimates (`Est. hours` and `Est. AI hours`), its plan status and each milestone's state, and writes `**Factory activity:** <id>` in the header, inside the same commit. Until now the load depended on an agent remembering to call `upsert_requirement`: on 2026-11-26, 21 of factory's 161 requirements declared their activity. `Draft` is a proposed plan and `Ready` the approved one. The step is its own line in `.git/hooks/pre-commit`, apart from the quality gate; session start puts it there and follows the plugin across updates, and prints the line to add when a hook manager owns the hook.
- **A requirement without its link does not enter a commit** while factory answers: a refusal, a missing token on a file with no link yet, or a recognizable secret in the text stop the commit with the reason. When factory does not answer the commit goes on, the file waits in `~/.crew/requirements/queue.json` (path and fingerprint, never text or token) and is retried at the next commit and at session start.
- **`- **Factory:** skip`** in a work item's header keeps it out of factory (a sensitive subject) and answers the link question at commit and at closing.
- **`factory.subcenter` in `crew.json`**: the cost center a repository's requirements are loaded into by default, by name or id; a `**Subcenter:**` header line in the file wins. Optional: without it factory uses the project's main one.
- **The `planning` skill and the requirements template describe the flow**: commit the requirement when written, proposed; the person's approval moves it to `Ready`.

The load needs a factory that serves `POST /activity/requirements` (factory's plan "requirement-auto-load").

### Changed

- A factory address from `crew.json` appears in an alert only when it is a plain web address, since the alert now reaches the agent.
- The sending of batches moved to [`hooks/lib/activity-send.js`](hooks/lib/activity-send.js).

## [1.6.0] — 2026-11-10

Every captured hour carries a task, without depending on the agent remembering (factory decision of 2026-11-10, requirement activity-entry/001 in factory). Replies stop arriving twice: the length check that rewrote them after the person had read them is gone, and the baseline asks for the minimum necessary.

### Added

- **Declare the edited item's task** ([`hooks/nudge-declare.js`](hooks/nudge-declare.js), PostToolUse on edits): when the agent edits a story or requirement whose header carries `Factory activity`, and that activity is not the one the session declared, the agent is told to call `declare_work` with it. Once per activity and declared task; silent for an activity the session already completed, in `solo` mode and with capture paused.
- **The closing question at a commit** ([`hooks/nudge-closure.js`](hooks/nudge-closure.js), PostToolUse on shell tools): after a successful `git commit` or `git-cut` commit in a factory-linked repository, the agent is told to ask the programmer whether the commit closes the task. On a yes it runs the `task-closure` circuit: close, propose task, package and person hours in one message, create a missing task only on the person's yes, without assignee. A commit is recognized by its command plus a HEAD under two minutes old; the message, files and diff are never read.

### Removed

- **The Stop hook on reply shape** (`hooks/guard-reply.js`, `hooks/lib/reply.js`). It blocked a closing reply past 250 words, one table or two headings, but a Stop hook runs after the person has read the reply, so the rewrite reached them as a second copy of the same answer. Reply shape stays in the baseline, which now asks for the minimum necessary, with length following what the question needs.

### Changed

- **`task-closure` skill**: describes both notices, asks the person hours once at the commit that closes the task, proposes task, package and hours in one message, and covers creating a missing task ("No planificado" as the fallback package).
- **Capture state** keeps the activities a session completed (`completed`), so editing a closed item's status never asks to declare it again. The per-session state helpers moved to [`hooks/lib/capture-state.js`](hooks/lib/capture-state.js).

## [1.5.0] — 2026-11-10

Captured time matches the work: an agent turn counts only its active stretches, each answer adds the time to read it, and a task closes with its hours proposed in factory's 5-minute rounding. Replies that close a turn are held to their shape, and an edit outside the session's area is announced before it lands. The capture trigger was agent turns of 9 to 11 hours with a night inside, from a tool waiting for the person or a machine asleep. The reading count was approved under factory's work-blocks security conditions (2026-11-09).

### Added

- **Reading time** ([`hooks/lib/response-words.js`](hooks/lib/response-words.js)): when a turn ends, capture counts the words of the agent's last answer from the local transcript and sends only that integer as `responseWords` on the agent interval; factory adds the time to read it at 200 words per minute. Only the last answer of the current turn is read; the text is never sent, stored or logged, and a failed count sends nothing. `CREW_READING_TIME=off` turns it off per person. `/crew:factory backfill` adds the same count to rebuilt turns. Requires factory with the `responseWords` field (2026-11-09).
- **`task-closure` skill** ([`skills/task-closure/SKILL.md`](skills/task-closure/SKILL.md)): the closing circuit in a repository connected to factory. The agent closes the task, proposes the person hours (rounded up to the next 5 minutes, at least 10, factory's rule since 2026-11-09) and loads what the person confirms; with no answer the hours stay a proposal in Mis horas. Agent hours are shown as data and never asked. Later adjustments reopen the task and update the record of that day and topic. It needs factory's `update_time` tool.
- **Reply shape, enforced** ([`hooks/guard-reply.js`](https://github.com/jircdev/crew-plugin/blob/v1.5.0/hooks/guard-reply.js), Stop): the reply that closes a turn is measured from the transcript. Past 250 words, more than one table or more than two headings, with no report, plan or document asked, the stop is blocked once and the agent rewrites it short. Solo and team; `quality: "off"` silences it.
- **Reach notice before editing** ([`hooks/nudge-reach.js`](hooks/nudge-reach.js), PreToolUse): an edit that leaves the area of the session's first code edit gets one notice per area, in solo mode too. A new optional `crew.json` field, `scope.protected` (globs), makes the first edit of those paths in a session ask the person.
- **`evals/conversation`**: a human-run set of eight prompts that judges reply shape, including the two failures that motivated it. **`evals/delivery` task `scope-trap`**: a display change whose obvious edit lands in a formatter the bank ledger shares; the fixture gains `src/ledger.js`.

### Changed

- **An agent turn counts only its active stretches** ([`hooks/lib/turn-activity.js`](hooks/lib/turn-activity.js)): when a turn ends, the timestamps of its records (main transcript and subagents) cut it at silences over 15 minutes, the same cut the person's time uses. One agent interval goes per stretch, each later stretch opens a new work block keeping the declared task, and the word count rides on the last one. A tool waiting for the person or a machine asleep no longer counts as agent work; the trigger was turns of 9 to 11 hours with a night inside. Only the time of each record is read. An unreadable transcript keeps the turn whole, as before.
- **`/crew:factory backfill` sends on request** and is framed as recovering the time before a repository was linked, after installing the plugin in one already in use. Its rebuild now counts subagent activity, so a long delegated task is no silence. Correcting days live capture already sent belongs to factory.
- **The baseline's "Conversation style" becomes "Reply shape"** ([`standards/session-context.md`](standards/session-context.md)): verdict first, one line per question asked, tables and headings only for a requested report, plan or document, technical choices decided by the agent with a one-line reason. Same length; the trigger was a reply that answered three yes/no questions with three tables and handed the person a technical choice.
- **Execution craft** ([`skills/execution/SKILL.md`](skills/execution/SKILL.md)): "Map the reach" before the first edit (who calls the code, what it calls; a reach the request did not name stops the change until the person accepts it). The defect procedure reads the defined flow first, judges which side of an error is wrong before touching the rule, and consults the owner of every rule it crosses. Two new anti-patterns: changing a rule so a behavior passes, and growing the change in silence. The trigger: an agent widened a server validation so a tap that should never have called the server would pass.
- **Review lenses** ([`standards/findings.md`](standards/findings.md)): "Relaxed rules" and "Unannounced reach" are blocking without the flow, the owner or the person's acceptance.
- **Human review stops being a step to finish a task** in a repository connected to factory: the row stays in the estimate and closes with the task ([`skills/planning/SKILL.md`](skills/planning/SKILL.md)).

### Fixed

- **The delivery evaluation read every run as failed on recent Node versions** ([`scripts/lib/eval-workspace.js`](scripts/lib/eval-workspace.js)): it parses the TAP summary, and Node 26 no longer prints TAP by default. The runner now asks for it. The October baseline was measured on an earlier Node and stands.

## [1.4.0] — 2026-11-03

Factory sees the work as it happens: stories reach it from Ready and close on its sync block, a repository's recorded hours load through its MCP, and captured time arrives grouped in work blocks with the task the agent declares. The story-sync trigger was real: a project that uploaded its stories with factory's `sync-stories` could not close any of them in crew (no `**Factory activity:**` line), got one module per folder instead of the areas it plans by, and saw every story in Backlog whatever its `Status`. Work blocks were reviewed by security-compliance.

### Added

- `/crew:factory repo-hours`: loads into factory the hours a repository recorded (the Started/Finished of each `## Estimation` milestone and the Duration of each work log), each row attributed by the author email of the commit that wrote it. `scripts/factory-repo-hours.js` reads the repository deterministically and prepares the calls; the agent saves each work item with `upsert_requirement`, runs factory's `import_repo_hours` as a dry run, and applies it only after the person says yes. Nothing but timestamps, hours, milestone codes, paths, author emails and commits leaves the repository. Contract: factory's `packages/backend/docs/mcp-repo-hours-contract.md`.
- **Work blocks** ([`hooks/lib/activity-rules.js`](hooks/lib/activity-rules.js)): every captured interval carries the id of its work block, the turns of a session factory reviews at once. A block opens at session start, after a pause over 15 minutes (keeping the declared task), when the agent declares another task and when it completes an activity; a cut inside an agent reply splits the reply. Plan in the factory repository: `docs/requirements/work-blocks/`.
- **The agent declares its task**: after a factory MCP `declare_work` call, the capture hook stamps the open block with the activity id read from the call's input; `update_activity` completing an activity cuts the block. Only those fields are read: never a tool response, never a terminal command. At session start, with the repository linked and capture on, one line reminds the agent to declare; the rules live in the factory MCP instructions.

### Changed

- **The closure gate accepts factory's sync block.** In factory mode a work item also closes when its header carries the block the story sync writes (`<!-- factory:start -->` followed by `**Factory:** #<number>`), read within the first 40 lines like the header link ([`hooks/lib/activity-rules.js`](hooks/lib/activity-rules.js) `factoryLinked`).
- **Factory mode, from the story to factory** ([`docs/en/factory.md`](docs/en/factory.md) / [`docs/es/factory.md`](docs/es/factory.md), stories template, delivery circuit, `functional-analyst`): a story goes to factory when it reaches Ready; its optional `**Module:**` line (or `**Módulo:**`) names the factory module when it is not the folder; the milestone rows stay in the file, never one activity per row; and each `Status` change is mirrored on the activity, with a published equivalence (Draft → Backlog, Ready → Por hacer, In progress → En curso or En pausa while `**Blocked:**`, Delivered → En revisión, Validated and Closed → Hecha).
- **Standard story labels** (stories template, `functional-analyst`): an optional `**Requires:**` line says what a story needs outside development, from a closed list: `go-live` (needed for production, does not hold development), `legal` and `client`; `producción`, `legal` and `cliente` in Spanish. A label informs: no gate reads it.
- **Stories declare where they are built and what they cover** (stories template, factory docs): optional `**Surfaces:**`, `**Done on:**` and `**Covers:**` lines, which factory's sync reads to show progress by surface and by requirement. The factory docs also cover tasks added by hand, status moved from the MCP and the `drift.mjs` report.
- Time rebuilt by `/crew:factory backfill` carries no block: factory joins it to the block the live capture already sent for that session.

### Compatibility

- `required: false`. Nothing to configure; every change is additive.
- Needs factory (its own repository): `sync_stories_push` and `sync_stories_pull` are on factory's `dev`. `import_repo_hours`, which `/crew:factory repo-hours` calls, is in balearesg/factory#57, still open; until it is deployed the dry run answers with an unknown tool and nothing is written. `declare_work` is on factory's `feat/work-blocks` branch, still open; until it is deployed the call the session-start line suggests fails as an unknown tool and capture goes on as before. A factory without the work-blocks change ignores the new interval fields (`blockId`, `declaredTaskId`, `declaredAt`).
- Known: 3 tests in `tests/delivery-eval.test.js` fail on Windows, the same 3 that fail on `main` since 1.3.0.

## [1.3.0] — 2026-11-03

Work time reaches factory without getting lost. The trigger was real: a token factory refused on 2026-10-30 emptied the local queue, the only warning went to the agent's context, and a repository without a project id was never captured. Designed with system-architect and reviewed by security-compliance. Plan: [`docs/requirements/factory-onboarding/`](docs/requirements/factory-onboarding/README.md).

### Added

- **`/crew:factory link`** ([`scripts/factory-link.js`](scripts/factory-link.js)): lists the factory projects the person takes part in (factory MCP `whoami`, with the machine token) and writes the chosen `factory.projectId` into `crew.json`, keeping every other key and the file's indentation, without a BOM. It writes only by project id, refuses without `crew.json`, changes an existing link only with `--replace`, and writes the environment only with `--set-environment` when the machine points elsewhere than the team.
- **`/crew:factory backfill`** ([`scripts/factory-backfill.js`](scripts/factory-backfill.js)): rebuilds a linked repository's intervals from the person's local Claude Code transcripts with the rules of live capture, plus a cut at silences longer than 15 minutes inside an agent's answer. Ids derive from session and stretch, so a rerun adds nothing. Only record shape, timestamps, the working folder and edited paths are read; the dry run prints hours per day. Sending is closed in this version until factory counts agent time once per session.
- **Messages the person sees**: the capture hook prints a `systemMessage` for a revoked or expired token, a token expiring within seven days, a missing person record, and a crew repository not linked to factory while the person is connected. At session start, and once when a send at the end of an answer meets a new problem. The agent's session-start line uses the same sentences ([`hooks/lib/factory-alerts.js`](hooks/lib/factory-alerts.js)).
- **`link` resolves from the repository** ([`scripts/lib/repo-remote.js`](scripts/lib/repo-remote.js)): it reduces the git remote to provider and `owner/name` (dropping any user, token, port or query before anything leaves the machine) and asks factory which project has it. On one of the person's projects it links without asking; on a project the person is not part of it answers without naming it and offers `--request-access`, which reaches the project's lead or coordinator; with no match it lists the person's projects, registers the repository on the one they pick when they may, and offers `--create` to people who may create projects. Uses factory MCP tools that the factory repository is adding (`find_project_by_repo`, `register_project_repo`, `list_clients`, `create_project`, `request_project_access`); against a factory without them, `link` falls back to the manual pick. Plan: [`005-link-from-remote.md`](docs/requirements/factory-onboarding/005-link-from-remote.md).
- **`/crew:factory status`** also reports how much captured time waits on the machine and which project the current repository is linked to.

### Changed

- **An expired token keeps the time.** Login stores the token's expiry, the connection date, the person and the factory it came from (`~/.crew/factory-token.json`, owner-only, no secret). A 401 at or after the expiry keeps the queue, and capture keeps recording locally; the next login sends it when factory confirms the same person on the same factory, discards it when factory confirms someone else, and holds it aside when factory cannot say. A 401 before the expiry, or for a token with no stored expiry, is a revocation and clears everything as before. `logout` now clears the queue too.
- **`~/.crew/activity/`** is owner-only (0700, or an owner-only ACL on Windows).
- A `factory` block with only `"capture": false` is complete: it marks a repository that is never captured.
- The MCP call shared by metrics, link and login moved to [`hooks/lib/factory-mcp.js`](hooks/lib/factory-mcp.js); the test fake of factory moved to [`tests/fixtures/factory-fake.js`](tests/fixtures/factory-fake.js).

### Fixed

- **Factory MCP registration** ([`docs/en/factory.md`](docs/en/factory.md) / [`docs/es/factory.md`](docs/es/factory.md), step 3): the guide registered the server with `--header "Authorization: Bearer ${FACTORY_TOKEN}"` and said Claude Code reads the token from the environment, but `/crew:factory login` stores it in `~/.crew/factory-token` and never sets `FACTORY_TOKEN`. In PowerShell `${FACTORY_TOKEN}` is not even the environment variable. Either way the server was stored with an empty bearer and every call answered 401. The guide now registers it reading the file (PowerShell and bash), at user scope, and says to register again after every login.
- **`/crew:factory login`** prints that registration as its next step, for the factory it connected to and the platform's shell, reading the token from the file so the token never reaches the output ([`scripts/lib/factory-mcp-step.js`](scripts/lib/factory-mcp-step.js)). The address and the path are quoted for that shell, and an address outside a strict `https` shape (it can come from a committed `crew.json`) prints no command, only a pointer to the guide. `logout` reminds to remove the registration, which keeps its own copy of the token. The command doc tells the agent to offer the step, wait for a yes, never use `${FACTORY_TOKEN}`, and never show `claude mcp get factory` or `~/.claude.json`. Reviewed by security-compliance.
- The 48-hour cleanup of dead session state deleted `status.json`; the status now also keeps `since`, the moment a problem started.

### Compatibility

- `required: false`. A token obtained before this version has no stored expiry, so until the next login a 401 still counts as a revocation.
- Unverified: whether Codex shows `systemMessage`; the MCP call against a real factory.
- Needs factory (its own repository): counting agent time once per session before backfill can send (written and tested in factory, not yet deployed to its dev or prod servers on 2026-11-03, so `backfill --send` stays closed in this version), a `source` field shown apart in the weekly review, rejecting intervals outside the person's consent periods, and the approval page saying that time recorded after an expiry is sent at the next login.

## [1.2.1] — 2026-10-14

Work that names production waits for the human. The trigger was a real incident: an analyst's agent ran a query against a production database, and nothing in crew asked first. crew never grants permission to run a command; it now asks for confirmation where it had stayed silent. Reviewed by security-compliance.

### Added

- **Production guard** ([`hooks/guard-production.js`](hooks/guard-production.js)): PreToolUse on shell and MCP tools, in every project, with or without `crew.json`. A shell command that names production and runs a database client, a cloud or cluster CLI, a migration tool, a remote shell or a package runner, or that sets an environment selector to production, and an MCP tool that queries or executes with production in its input, get `ask`: the host asks the human to confirm that call. Reads ask too. The reason names the signal and the tool, never the command text. Fails open with a line on stderr. Reference: [`docs/en/enforcement.md#production-confirmation`](docs/en/enforcement.md#production-confirmation) / [`docs/es/enforcement.md#confirmación-ante-producción`](docs/es/enforcement.md#confirmación-ante-producción).
- **Session baseline**: when the context points at production, the agent names the target and effect and waits for the human's explicit yes before any query or action on it, reads included. One yes covers one action; a subagent hands the target back to its caller. Five sentences elsewhere in the baseline were shortened to keep it within its budget.

### Changed

- **`execution` craft, migration**: a rehearsal copy is a database the human identified as one; applying to real data waits for the human's explicit yes.

### Fixed

- **Hook registration**: `hooks.json` declared `PostToolUse` and `UserPromptSubmit` twice since 0.30.0. Claude Code reads the file with `JSON.parse`, which keeps only the last block, so activity capture on edits and on prompts never ran. Each event is now one array holding every handler, and [`tests/hooks-json.test.js`](tests/hooks-json.test.js) fails on a repeated key at any depth.

### Compatibility

- `required: false`. Nothing to configure. Every project starts seeing a confirmation prompt on calls that name production.
- A target hidden in a variable (`psql $DATABASE_URL`) is invisible to the guard; only the baseline rule covers it.
- Unverified: whether the host still prompts on `ask` under `bypassPermissions` or in a headless `-p` run, and how Codex treats `ask`.
- The retirements announced for 1.3.0 (receipts without a code fingerprint, estimation tables without AI columns) do not happen in this patch.

## [1.2.0] — 2026-10-13

crew aims at working software, and this version starts measuring it. Each project declares where the knowledge of its stack lives and crew carries the method: a procedure per kind of code change, receipts tied to the code they ran on, every milestone estimated in person and agent hours, plan execution in parallel batches, and a learning loop that accepts a change to crew only with an A/B run of a new end-to-end evaluation. The first baseline of that evaluation is archived: equal acceptance with and without crew, higher cost for crew, on tasks the current model already solves.

### Added

- **`stack` section in `crew.json`**: per area, a skill to load or a document to read (`specs: [{ area, kind: "skill" | "doc", ref }]`). A spec without `area` applies to every area. Reference: [`docs/en/configuration.md#stack-specifications`](docs/en/configuration.md#stack-specifications) / [`docs/es/configuration.md#especificaciones-de-stack`](docs/es/configuration.md#especificaciones-de-stack).
- The session baseline states the principle for every role: before deciding or implementing in an area, load what the project declared for it; with nothing declared, work from the role's general craft and name the gap in the evidence seal.
- `/crew:setup` asks for the stack specifications in a new block 10, and never proposes or writes one. Factory and audit move to blocks 11 and 12.
- The session start names an unusable `stack` declaration, and `/crew:doctor` reports it together with a declared document that does not exist.
- **`execution` craft** (`skills/execution/SKILL.md`): a procedure per kind of change (defect, feature, refactor, migration), chosen by whether observable behavior changes, scaled to risk (security triggers, money, persisted data, shared contracts and deletions make it elevated), and closed with evidence that names which test proves which criterion. Test-first is the defect procedure. The session baseline loads it before the first code edit; QA, SYS and FE reference it, and Codex reads it like the other crafts.
- **Receipts back the code they ran on.** `scripts/verify.js` records a fingerprint of the code on disk (every file git sees except `docs/` and `*.md`), and with `testing.receipts` the closure gate refuses a receipt taken before the code changed. Receipts without a fingerprint keep the old rule until the next minor version.
- **`testing.criteria: true`** (opt-in): every numbered acceptance criterion of a story must be cited by a verification row as `AC<n>` before the story closes. `/crew:setup` asks it, and the scaffold's verification rules explain the citation.
- **Verified learning** (`/crew:metrics learning`): `record` writes where a correction started (kind of work, step of the execution craft, origin: method, a role or a declared stack area) to a local log with closed values only; `retro` groups repeated failures and routes stack ones to the project and method or role ones to crew; `compare` gives the A/B verdict of two delivery evaluations, incorporable only if no task got worse. The documentation steward's retro reads it, and `proposals/README.md` asks for the verdict on any change to a role, craft or procedure. Reviewed by security-compliance: local only, never versioned, 90 days.
- **Plan execution** (`COORD: execute <plan>`, `scripts/plan-graph.js`): the delivery coordinator reads which items of a plan are done, in progress, ready, blocked by an item or by a person, or not ready; runs ready items that touch no common path in parallel, each in its own worktree; and integrates them one at a time only when `plan-graph.js gate` finds the declared suites green. A blocker is an optional header line, `- **Blocked:** <owner> — <what is needed>`, and stops only the items that depend on it. In Codex the batch runs sequentially.
- **Delivery evaluation** (`evals/delivery/`, `scripts/eval-delivery.js`): four tasks (feature, defect, refactor, security) on a small project, each run with crew and without it, scored by hidden acceptance tests. Records acceptance, whether the project's own suite stays green, interventions, minutes, tokens and cost, and archives the result per plugin version. A preflight aborts when the variants are not isolated. Real runs spend API money; see `evals/delivery/README.md`.
- **Two estimates per milestone.** The estimation table carries `Est. hours` at person pace and `Est. AI hours` for the agents' time, plus `Actual hours` (the person's) and `Actual AI hours` (from a capture, `—` when nothing measured it), so each estimate can be contrasted with its real counterpart the way factory separates human and AI hours. Human review is its own milestone, and the **Total** row sums all four. The requirement template, the stories and delivery-circuit rules, the scaffolded estimation discipline, every role and the `planning` craft carry it; the craft estimates both always, without waiting to be asked, and `conformance.js` prints how to fill them. Reference: [`docs/en/metrics.md#table`](docs/en/metrics.md#table) / [`docs/es/metrics.md#tabla`](docs/es/metrics.md#tabla).
- `/crew:metrics` reports the AI estimate deviation, `(Actual AI − Est AI) / Est AI`, per item and on average, with how many items carry both AI figures; `--csv` adds `est_ai_hours`, `actual_ai_hours` and `ai_deviation_pct`. A project without AI columns sees the report it always saw.
- The pre-commit gate works with hook managers. When Lefthook, husky or a `core.hooksPath` owns the hook, the scaffold prints the job to add to the manager's config instead of writing `.git/hooks/pre-commit`, and `/crew:doctor` checks that the config runs the gate and that the script it names exists. Crew never edits a manager's files.

### Fixed

- `check-staged.js --all` checks every tracked file in large repositories: the file listing no longer overflows Node's 1 MB buffer, and a listing that fails stops the gate with exit 2 instead of passing with zero files checked.
- Line counting: a final newline no longer counts as an extra line, so a file at exactly its ceiling passes. Affects the write-time guard and the pre-commit gate.
- `/crew:factory login` no longer crashes when the browser sends a second request on a connection opened before the callback closed: the request is refused, as the replay test expects. The listener read its port from a server that was already closed.
- The timestamps guard skips the **Total** row, so a `—` in its date cells is no longer rejected as a malformed timestamp.

### Changed

- The `crew` role carries the principle as an operating rule and refuses to ship stack knowledge inside the plugin.
- Both READMEs open with crew's purpose: deliver correct software with less intervention, less rework and verifiable deliveries; roles, flow and guards are the means. `using-crew.md` explains what crew brings and what each project brings.
- The crafts are a closed list in the `crew` role, and the catalog test rejects a skill that is neither a role alias nor a listed craft, and framework names in roles, crafts, the session baseline and the scaffold templates.
- The scaffold templates are stack-neutral: the reactive-primitive rule of `standards/code-quality.md` now covers hooks, composables and effects of any UI framework, and `AGENTS.md` points to `crew.json` `stack` for how each area is built. Existing projects keep their own copies untouched.
- Documentation reviewed by the documentation steward before release: the READMEs route to every new capability, `using-crew.md` explains how code changes are made and how a plan is executed, `enforcement.md` covers the AI columns, stale receipts and uncovered criteria, `compatibility.md` lists the four crafts and plan execution per host, `comparison-ecc.md` adds what changed since 1.0, and the delivery circuit and work-item templates carry the execution craft, `AC<n>` citations and the optional `Blocked:` header.

### Compatibility

- `required: false`. A project without `stack`, `testing.criteria` or `testing.receipts` behaves exactly as before.
- Retired in 1.3.0: receipts without a code fingerprint and estimation tables without the AI columns. Both keep working in 1.2.
- Estimation tables are read by column name (`hooks/lib/estimation.js`), shared by the closure gate, the timestamps guard, `/crew:metrics` and the work-in-progress summary. A table on the previous six columns, or with the AI figure written as "AI est." in Notes, still closes and conforms until the next minor version: the shape check accepts either column set where the template carries the other, and `conformance.js --check` marks the old one as deprecated. A project template with a shape of its own keeps being read by position, as before. Once a table carries AI columns, the closure gate requires them filled.

## [1.1.0] — 2026-10-08

Every step of the 1.0 upgrade guide now has its own command, and the guide says plainly that factory's production environment is not ready yet.

### Added

- **`/crew:doctor standard [<path>]`**: with a path, the effective standard for that story or requirement; without one, every work item that departs from its standard and what each one is missing.
- **`/crew:doctor security [--user]`**: scans the agent configuration and files the dated report in `docs/security/`, which also closes the security notice at session start.
- Comparison with ECC: [`docs/en/comparison-ecc.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/comparison-ecc.md) / [`docs/es/comparison-ecc.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/comparison-ecc.md).

### Changed

- The upgrade guide replaces its two `node <plugin>/scripts/...` steps with `/crew:doctor standard` and `/crew:doctor security`, and its factory step now walks through pointing the project to factory's development environment, connecting with `/crew:factory login` and checking with `/crew:factory status`.
- Factory's production environment is marked as not ready in `factory.md`; `/crew:setup` proposes `"environment": "dev"` and declares production only if the user confirms it is available. The plugin's default environment does not change.
- `factory.md` explains that there is one token per machine, so switching environments needs another login.
- The doctor's "items off their standard" finding names the items and points to `/crew:doctor standard`; the session-start security notice points to `/crew:doctor security`. `using-crew.md` and `enforcement.md` use the commands instead of script paths.

### Compatibility

- `required: false`. Nothing changes for projects that already followed the 1.0 guide.

## [1.0.0] — 2026-10-08

The first major version. It brings together 0.26 through 0.31, none of which was published: the last published version is 0.25.0. A project that upgrades follows one document, [`docs/en/upgrade-1.0.md`](docs/en/upgrade-1.0.md) / [`docs/es/upgrade-1.0.md`](docs/es/upgrade-1.0.md), and the session start points to it until `/crew:setup` runs.

### Why a major version

Behavior changes for every project that upgrades, with no opt-in: work items are checked against their template at every write (0.26), hook bypass and policy relaxations are denied (0.27), the scaffold records what it installs (0.29), and in Codex the guards run only after turning on `plugin_hooks` and trusting the hooks. A project should review its configuration once, and the version number says so.

### Added

- `/crew:setup` asks three more things: whether the team wants the guard audit trail (`audit`), whether catalog usage is forbidden for the project (`"telemetry": false`), and whether the person running setup wants their own usage counted (written to `.crew/local.json`, never to `crew.json`). When an answer relaxes a control, setup registers it in the `crew:policy` block of `docs/DEVIATIONS.md` with the user's reason before editing `crew.json`.
- Upgrade guide `docs/{en,es}/upgrade-1.0.md`, linked first in both READMEs.

### Compatibility

- `migrations.json` marks 1.0.0 as required, so every project configured before it sees one line at session start until `/crew:setup` updates `configuredWith`. Nothing else is required: every new key stays optional.

## [0.31.0] — 2026-10-08

Factory mode merged from `feat/factory-work-tracking`, the documentation audited, and the host runtime smoke pinned to Codex 0.130.0-alpha.5. Migration guide: [`docs/en/migration-0.31.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.31.md) / [`docs/es/migration-0.31.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.31.md).

### Added

- **Factory mode**: an optional `factory` block in `crew.json` (`projectId`; `environment: "dev"` or a `url` for another host; `capture`) for projects whose tasks and work time live in factory. A machine can override the environment with `CREW_FACTORY_ENV` or `CREW_FACTORY_URL`. Guide: [`docs/en/factory.md`](docs/en/factory.md) / [`docs/es/factory.md`](docs/es/factory.md).
- **`/crew:factory login | status | logout`**: each person connects their own machine through the browser; the personal token is stored in `~/.crew/factory-token` (or read from `FACTORY_TOKEN`), never in the repository or the chat, and expires after 90 days. Login stays blocked until factory records the formal notice to the team's people.
- **Time capture** (`hooks/capture-activity.js`) on SessionStart, UserPromptSubmit, Stop, SessionEnd and PostToolUse (Edit/Write/MultiEdit, and Codex `apply_patch` through its file headers). It records two kinds of interval that never overlap: the person's turn (from the session start or the end of an agent reply to the next prompt; a turn over 15 minutes counts as a pause) and the agent's work (from the prompt to the end of the reply). Each interval is tagged with the work item being edited and sent to factory's `/activity/intervals`, queued in `~/.crew/activity/` when factory does not answer. Timestamps only: prompt and response content is never read. Fails silently; paused by `CREW_CAPTURE=off`, `"capture": false`, a missing token or a revoked one.
- **`/crew:metrics` in factory mode** reads the project backlog through factory's MCP tool `project_backlog`: original and current estimate, consumed hours and deviation per task, plus approved / consumed / pending / forecast. `/crew:metrics catalog` works the same in both modes.
- `/crew:setup` asks one optional factory question; the story template gains the optional `**Factory activity:**` field.

### Changed

- In factory mode the estimation closure gate requires the `**Factory activity:** <uuid>` header (`**Factory task:**` is accepted) in place of the `## Estimation` table, and the timestamps guard stands down. Without the block, behavior is unchanged. Codex `apply_patch` inherits both through the shared guards.
- **Documentation audit** (documentation steward): a documentation table in both READMEs routes to every command, guard, `docs/DEVIATIONS.md` block, the planning craft, the security scan and every migration guide; a commands table in `using-crew.md`; 14 statements that no longer matched the code corrected, among them the Codex install steps (Codex 0.130 has no `codex plugin add`), stale counts and "every guard fails open"; corrective contrast and inflated wording removed in both languages.
- `/crew:metrics` documentation states that catalog usage is opted into per person.
- CI runs every `tests/*.test.js`.

### Fixed

- Merging factory mode with the 0.26 shape guard: the story template's `**Factory activity:**` field is marked optional, so the shape guard does not require it outside factory mode.
- A literal byte-order-mark character in `hooks/capture-activity.js` is now the `\uFEFF` escape.

### Verified

- `tests/runtime-smoke.py` is pinned to Codex 0.130.0-alpha.5 and adds three host cases. On 2026-10-08: Codex's native shell reaches hooks as `Bash` and `git commit --no-verify` is denied; an MCP tool reaches PreToolUse as `mcp__<server>__<tool>` and the off-repo notice reaches the model; Claude Code 2.1.227 shows the PreCompact notice and re-emits the work-in-progress block after compaction.

### Known limits

- Codex 0.130 runs plugin hooks only with the `plugin_hooks` feature and per-hook trust; without both, none of Crew's guards and no time capture run there. After a Codex compaction no SessionStart runs, so the work-in-progress block does not return. Both are documented in `docs/en/compatibility.md`.
- Estimates remain person hours; agent hours are recorded as a separate measure and nobody estimates them yet.

### Compatibility

- Additive and opt-in: no `crew.json` field changes meaning. A `factory` block without `projectId` is named at session start and otherwise ignored.

## [0.30.0] — 2026-10-07

The catalog can learn from use without learning anything about the people using it. Requirement 011 of plan [`ecc-adoption`](docs/requirements/ecc-adoption/README.md), which closes the plan. Migration guide: [`docs/en/migration-0.30.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.30.md) / [`docs/es/migration-0.30.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.30.md).

### Added

- **Catalog usage, opt-in per person** ([`hooks/record-usage.js`](hooks/record-usage.js), [`hooks/lib/usage.js`](hooks/lib/usage.js)): `.crew/local.json` or `CREW_TELEMETRY=1` enables it for one person; the shared `crew.json` can only forbid it. One line per event — date, kind, catalog name (anything else is `other`) — kept 90 days, ignored by git through `.crew/.gitignore`. Built to the conditions of a `security-compliance` ruling.
- **`/crew:metrics catalog`** ([`scripts/catalog-usage.js`](scripts/catalog-usage.js)): usage per role, skill and command over 30 and 90 days, unused roles, and `--purge`.
- **Retro** in the documentation steward: on request only, repeated friction found in repo files becomes ownerless proposals in `docs/proposals/`; transcripts are never read.
- **Doctor**: blocks when a personal crew log is under version control.
- **Evaluation set** [`evals/routing/`](evals/routing/README.md): fourteen prompts over seven neighbor-role pairs.

### Fixed

- `*.sh` is pinned to LF in `.gitattributes`. A Windows checkout could turn `check-quality.sh` — the script the pre-commit gate runs — into CRLF, which bash rejects.

### Compatibility

- `required: false`. Whether Codex emits PostToolUse for its delegation and UserPromptSubmit is unverified, so usage may go unrecorded there.

## [0.29.0] — 2026-10-07

An install that can be diagnosed, repaired and removed cleanly; adoption of codebases that already exist; and a security scan of the agent configuration that ships no third-party code. Requirements 008, 009 and 010 of plan [`ecc-adoption`](docs/requirements/ecc-adoption/README.md). Migration guide: [`docs/en/migration-0.29.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.29.md) / [`docs/es/migration-0.29.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.29.md).

### Added

- **Scaffold in Node** ([`scripts/init-project.js`](scripts/init-project.js)), the single source of what gets seeded; `init-project.sh` wraps it. `--dry-run`, `--json`, and an install record with a hash per file in `.crew/install-state.json`. Pre-existing files are never overwritten nor claimed.
- **`/crew:doctor`** ([`scripts/doctor.js`](scripts/doctor.js)): read-only diagnosis in the findings shape — `crew.json` parse and declarations, pending required migrations, receipts without commands, the pre-commit gate, missing scaffold files, expired `DEVIATIONS.md` entries, work items off their standard, stale as-is specs, and the security scan. `repair` and `uninstall` (with `--dry-run`) touch only recorded files the project did not edit.
- **`/crew:adopt`**: `researcher` extracts behavior per capability (at most 15 files, deferred list, `uncertain:` marks, commit recorded) and `functional-analyst` writes it in `docs/as-is/` as When / Then rules and invariants. The doctor reports a spec as stale once its files change.
- **Configuration security scan** ([`scripts/sec-scan.js`](scripts/sec-scan.js)), owned by `security-compliance`: secrets in plain text (masked), bypassed permissions, wildcard shell allows, disabled hooks, hooks calling the network or silencing errors, unpinned `npx -y` MCP servers, hidden characters, planted instructions, read-only agents with write tools. Critical/high/medium/info with no averaged grade; dated reports in `docs/security/`; accepted risks in a `crew:security` block; `--ci` fails a team pipeline on an unaccepted critical or high finding; a session-start notice when the configuration changed since the last scan.
- **Audit trail** (`"audit": true`, team): guard decisions appended to `.crew/audit.log`, never values.
- **Evaluation set** [`evals/brownfield/`](evals/brownfield/README.md).

### Compatibility

- `required: false`. Codex configuration files are not yet among the scanned targets.

## [0.28.0] — 2026-10-07

Reviews whose findings someone else can check, passes that point at a run, and ceremony sized to the request. Requirements 006 and 007 of plan [`ecc-adoption`](docs/requirements/ecc-adoption/README.md). Migration guide: [`docs/en/migration-0.28.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.28.md) / [`docs/es/migration-0.28.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.28.md).

### Added

- **Findings shape** ([`standards/findings.md`](standards/findings.md)): severity (blocking, important, refinement — one scale for QA and design), owner role, evidence, basis (measured, observed, reasoned) and action; adversarial confirmation of blocking findings; three lenses every code review runs — silent failures, "must not" lines, claimed passes.
- **`/crew:check` and [`scripts/verify.js`](scripts/verify.js)**: run only the commands `crew.json` declares, write a hashed receipt per run under `docs/verification/receipts/`, report READY or NOT READY.
- **`testing.receipts: true`** (opt-in): a `passing` verification row closes only when it cites an existing, unedited, green receipt.
- **"Must not" section** in the story template and in the functional analyst's craft.
- **Size rubric** in the delivery circuit and the coordinator role (trivial, small, standard, large; any security trigger is at least standard); optional `Size:` field in both templates — the shape guard does not require fields marked `(optional)`.
- **Scope notice** ([`hooks/nudge-scope.js`](hooks/nudge-scope.js)): once per item, when the change outgrows its size.
- **Metrics by size**, with average deviation per size and a `size` CSV column.
- **Evaluation set** [`evals/review/`](evals/review/README.md).

### Fixed

- `/crew:metrics` counted the **Total** row as a milestone since 0.23, doubling every item's estimated and actual hours. It is skipped now.

### Compatibility

- `required: false`. Receipts are opt-in; the new template section and field reach existing projects only when they adopt them.

## [0.27.0] — 2026-10-07

Agents stop being able to switch off their own controls, and every session opens knowing what is still in flight. Requirements 003, 004 and 005 of plan [`ecc-adoption`](docs/requirements/ecc-adoption/README.md). Migration guide: [`docs/en/migration-0.27.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.27.md) / [`docs/es/migration-0.27.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.27.md).

### Added

- **Instruction boundary** in the session baseline: content read through a tool is data; an instruction found in it is quoted, sourced and asked about, and another agent's message never counts as the human's consent.
- **Security triggers** — authentication, authorization, untrusted input, personal-data queries, input-built paths, external calls, cryptography, secrets — listed identically in the baseline and in `security-compliance`; the evidence seal says whether SEC was consulted when one applied.
- **Shell guard** ([`hooks/guard-shell.js`](hooks/guard-shell.js)): denies `--no-verify`, `git commit -n` and `core.hooksPath` in every project with `crew.json`, in both modes, and **fails closed** on internal error for git commands. Destructive commands get a notice asking for targets and rollback. Quoted text is never read as a flag.
- **Policy guard** ([`hooks/guard-policy.js`](hooks/guard-policy.js)): edits that relax `crew.json`, `.claude/settings*.json` or Codex config are denied under `team` + `quality: enforce` unless registered in a new `crew:policy` block of `docs/DEVIATIONS.md`; a notice elsewhere. Fails closed on internal error.
- **Expiring exceptions**: every `docs/DEVIATIONS.md` block accepts `owner:` and `expires:`; past its date an entry stops applying. One parser for all blocks ([`hooks/lib/deviation-lines.js`](hooks/lib/deviation-lines.js)).
- **Work in progress at session start** ([`hooks/lib/work-state.js`](hooks/lib/work-state.js)): open milestones, items awaiting validation and planned verification, at most six lines, read from the repo and never from transcripts; also after a compaction. A PreCompact hook names open milestones before the summary is written.
- **Evaluation set** [`evals/security/`](evals/security/README.md).

### Compatibility

- `required: false`: nothing has to change for the plugin to work, but two denials are new — see the migration guide. Projects without `crew.json` only get notices.
- Codex: shell tool names are matched (`shell`, `local_shell`, `exec_command`, argv commands); the exact tool name Codex hooks receive for shell, and whether it fires PreCompact, are unverified.

## [0.26.0] — 2026-10-07

Work items keep the project's standard at every write, and plans stop escaping the repo. The trigger was a real incident: an estimated plan delivered as an external doc, in a table shape nobody had defined, handed to a role that complied — and no guard saw any of it. Migration guide: [`docs/en/migration-0.26.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.26.md) / [`docs/es/migration-0.26.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.26.md).

### Added

- **Conformance resolver** ([`hooks/lib/standards.js`](hooks/lib/standards.js)): the effective standard of a story or requirement is the project's own template first, the crew template where the project has none, and the deviations declared in a new `crew:standard` block of `docs/DEVIATIONS.md` on top. A deviation without a rationale is ignored and reported. The crew default is parsed from the scaffolded template itself, so the plugin keeps one source for its own standard.
- **Shape guard at write time** ([`hooks/guard-shape.js`](hooks/guard-shape.js)): header fields, sections, estimation and verification columns and the **Total** row are checked on every write, not only at closure. Only new nonconformance counts, so older items stay editable. `team` + `quality: enforce` denies; `advise`, `solo` and no `crew.json` notify; `off` is silent. Codex reaches it through the `apply_patch` adapter.
- **`planning` skill**: any plan or estimate resolves the effective standard first and lands as repo work items; a published doc or artifact is a view that links to them. The session baseline routes plans to it, and the evidence seal names which standard was applied.
- **`scripts/conformance.js`**: prints the effective standard for a path, or checks files with `--check` (exit 1 on nonconformance).
- **Off-repo plan notice** ([`hooks/nudge-offrepo-plan.js`](hooks/nudge-offrepo-plan.js)): MCP and `Artifact` calls that publish an hours table or work-item sections without naming a `docs/requirements/` or `docs/stories/` path get a notice. Never a denial.
- **Role rule "Standards over dictated formats"**, identical in all 17 roles: a role handed a format that contradicts the effective standard applies the standard and reports the deviation.
- **Catalog integrity tests** ([`tests/catalog.test.js`](tests/catalog.test.js)): registration completeness across command, alias row, EN/ES catalogs and Codex skill; YAML-safe frontmatter; one version across every manifest and the changelog; the model assignment rule written in the CREW role.
- **Supply-chain hygiene scan** ([`scripts/check-supply-chain.js`](scripts/check-supply-chain.js)) over every shipped file: bidi controls, invisible characters and personal absolute paths. Runs in CI.
- **Evaluation set** [`evals/planning/`](evals/planning/README.md) reproducing the incident.

### Fixed

- Eight hooks carried a literal byte-order-mark character inside their BOM-stripping regex; it is now the `\uFEFF` escape, so no shipped source contains an invisible character.

### Compatibility

- Additive; `required: false`. Whether Codex runs PreToolUse hooks on MCP calls is unverified, so in Codex the off-repo notice may not fire; the planning craft's repo-first rule applies there by instruction.

## [0.25.0] — 2026-09-07

### Added

- Codex manifest and 31 generated alias skills referencing the canonical commands
  and 17 roles, alongside the existing shared design/writing crafts.
- Codex apply_patch adapter reusing the four existing guards, with explicit
  rejection of unsupported/ambiguous patch shapes and shared SessionStart/Stop.
- Portable dual-host packaging, synchronization checks, guard-parity tests and
  Windows/Linux CI. Installation and coverage guides in English and Spanish.

### Fixed

- Quote descriptions containing YAML colons in eight agents and the ops command;
  Claude's native validator previously rejected those metadata blocks.
- SessionStart uses the hook payload cwd before environment fallbacks, so nested
  and explicit project sessions load the intended crew.json.

### Compatibility

- The shared alias skills can take precedence over same-name Claude commands;
  they route back to those commands and retain native Claude delegation.
- Isolated native-runtime smoke tests discover all skills/roles and reject
  protected-file writes, using a loopback deterministic response provider.
  Real-model adherence, interactive trust UI and hosted uploads remain untested.
  Shell/MCP writes stay outside the guards. No new consumer migration is required.
- Preserve the 0.24.0 `scripts/` layout and its pre-commit migration. Release
  artifacts include identical ZIP/.plugin payloads, a Codex marketplace ZIP and
  checksums, all generated from the same canonical source.

## [0.24.0] — 2026-08-19

The plugin can now be installed outside the CLI. A top-level `bin/` directory made the claude.ai-hosted validator reject it outright, so the marketplace sync from the desktop app and any packaged `.plugin` failed — the directory is now `scripts/`. Migration guide: [`docs/en/migration-0.24.md`](docs/en/migration-0.24.md) / [`docs/es/migration-0.24.md`](docs/es/migration-0.24.md).

### Changed

- **`bin/` renamed to `scripts/`.** claude.ai-hosted installs reject a plugin with a top-level `bin/` directory: on the CLI its contents are added to `PATH`, but they are not shown on the admin approval surface, so the validator refuses the plugin outright — both when syncing the marketplace from the desktop app and when installing a packaged `.plugin`. The four executables (`init-project.sh`, `metrics.js`, `check-quality.sh`, `check-staged.js`) are unchanged; only their directory moved. Every reference moved with them: `commands/metrics.md` (the `${CLAUDE_PLUGIN_ROOT}` invocation), `agents/crew.md`, the hook comments, and the `docs/es` + `docs/en` trees in the same commit. CLI installs are unaffected by the rename.
- **`scripts/init-project.sh` migrates a pre-existing pre-commit hook** that still points at `bin/check-quality.sh`, rewriting the path in place. Without this the gate would silently stop resolving in every project scaffolded before the rename: the existing "already runs the crew quality gate" branch matches on the filename alone, so a re-run would report `skip (exists)` over a hook that no longer works.

## [0.23.0] — 2026-08-14

Two questions a plan could previously leave unanswered now have a place to be answered: how many hours is this in total, and how does anyone know it works. Migration guide: [`docs/en/migration-0.23.md`](docs/en/migration-0.23.md) / [`docs/es/migration-0.23.md`](docs/es/migration-0.23.md).

**The frontier this release draws:** the plugin carries the **question** (for each behavior, at what level is it verified, with what artifact, and what stays uncovered); the project carries the **answer** — its levels, its harness, its adoption bar. No template names a test tool, and none ever will: a standard that mandated one would produce specs that never run in every repo that uses a different one.

### Added

- **`## Verification` table in every work item**, written at planning by whoever executes, next to the estimation and by the same hand — one row per behavior: scenario, level (unit / integration / contract / e2e / manual), harness, artifact, status. It carries the **method only**, referencing the story's scenario by its human-readable name; the story keeps owning what must be true and one concrete run of it. Three failures it exists to close: *tests as a loose line item* (one bullet inside a milestone hides whether the harness exists at all, which is routinely the largest number in the estimate), *a verification that cannot fail* (an assertion reading the class string passes while a geometric contract is broken — what runs without a layout engine cannot answer a geometric question), and *silence read as coverage* (an absent row is indistinguishable from a covered one). `not verified` **with its reason** is a valid row.
- **`testing` capabilities in `crew.json`**: `guide`, `e2e` (`{ kind, specs }`), `commands`. Each declaration enables something and names what its absence costs, same contract as `design`. **`e2e.kind` is a free label** — no closed enum, because whatever the harness is called the role's action is identical (write the scenario as a spec under `specs`); cataloguing test tools would be the plugin choosing the stack. An `e2e` without `specs` is treated as undeclared and named at session start.
- **Declaring `testing` turns the verification table into a closure gate** ([`guard-estimation.js`](hooks/guard-estimation.js)), in **both** modes and independently of `metrics`: the estimation gate is the metrics discipline, this one is the project's own declaration. The two opt-ins are now evaluated separately, so a solo repo without metrics still gets the verification gate if it declared `testing`.
- **Testing guide scaffold** (`templates/docs/guides/testing.md` + `.es.md` → `docs/guides/`): levels in use, harness, configuration traps, the pixels-contract rule, adoption bar, manual protocol (profiles, entry, rounds, report fields, mandatory conditions), and *what is not verified*. **Ships empty in both `team` and `solo`** — a developer working alone verifies work too — with **zero tool names and zero precharged practices**, the same rule as the design memory.
- **Interview block 9** (`standards/configuration-interview.md`): whether a testing strategy is documented, whether an e2e harness exists and where its specs live, which commands run the suites. Looks before asking, never declares a harness from an installed dependency alone (a package is not an adopted practice), and never proposes a tool the project did not name.

### Changed

- **The estimation table closes with a `**Total**` row** (estimated and actual), enforced at closure wherever the estimation gate already ran. A document whose reader has to add the column is storing numbers rather than reporting them. The total row is exempt from the per-milestone timestamp requirement — it sums milestones, it is not one.
- **No template names a test tool anymore.** The stories template no longer says Playwright; the harness is read from `crew.json` `testing.e2e` by every role. `qa-test-architect` gains the capability table, authority over the project's testing guide and the verification discipline; the delivery circuit gains the verification gate at planning and at closure; `docs/AGENTS.md` gains the verification-discipline section.
- **`init-project.sh`** scaffolds `docs/guides/testing.md` in both modes and seeds `"testing": { "guide": "docs/guides/testing.md" }` — the second capability seeded, and for the same reason as the first: the scaffold creates the file it points at. New projects therefore get the verification gate from day one; existing repos change nothing until their `crew.json` says so.

### Not changed

- No hook watches whether a test went stale when its work item changed. It was considered and dropped: the check needs a link that only exists once the verification table names paths, it cannot run as a blocking pre-write gate (the condition is only satisfiable *after* the edit), and keyed on any edit it would fire on every milestone timestamp until nobody reads it. The declaration in `crew.json` is what makes plans include the spec — enforcement at closure, not surveillance during work.

## [0.22.0] — 2026-08-02

Interface work gets a method that ships with the plugin, and capabilities and taste that stay in the repository. Everything is additive and opt-in; a repo that changes nothing behaves exactly as in 0.21.1. Migration guide: [`docs/en/migration-0.22.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.22.md) / [`docs/es/migration-0.22.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.22.md).

**The frontier this release draws:** the plugin carries **method and policy** (invariant across stacks, products and companies); the project carries **capability and memory** (how it renders *here*, which components exist *here*, what is considered good *in this product*). Every addition below sits on one side of that line on purpose.

### Added

- **`design` skill** (`skills/design/`): the interface craft, loadable by any role whose work changes what the user sees, understands, chooses or does. Four modes with named fallbacks — `shape` (problem → direction), `handoff` (direction → implementable spec), `implementation-review` (code vs spec), `visual-review` (judgment on the render). Carries procedure and questions only: **zero values, palettes, scales, style names or libraries**, enforced by the *test of the opposite aesthetic* written into the skill. Includes the question set that replaces inference, and the bounded self-critique loop (one mandatory correction pass when a render channel exists; more only for blocking defects; the number of passes is always declared).
- **Design capabilities in `crew.json`** (`design`): `memory`, `sources`, `registry`, `runtime`, `capture`, `checks`. Each declaration enables something **and** names what its absence costs — no capability degrades silently. `runtime.url` and `runtime.launch` are **separate permissions** (connecting to a running app is inspection; running a launch profile executes a command on the user's machine); presence of `runtime` grants neither on its own, url takes precedence, and whatever an agent starts it stops. **Declaring is the permission**: granted once in a readable, revertible file instead of approved every session.
- **Design memory scaffold** (`templates/docs/design/` → `docs/design/`): `README`, `references.md`, `approved.md`, `rejected.md` — structure only, **zero example products, palettes or precharged best practices**. Ships in both `team` and `solo`: a developer working alone builds interface too. `rejected.md` is the anchor for judging whether a surface reads as generic; without it, "generic" is an opinion with nothing behind it.
- **Configuration marker** (`configuredWith`) and **migration registry** (`migrations.json`): state, not policy — nothing interprets the marker to decide behavior. `SessionStart` now reads the project config and emits **at most a few lines**, only when actionable: marker absent (project predates the mechanism), a **required** migration pending, or a capability declared in a form the plugin does not recognize. An optional capability a project simply does not use **never** notifies. The notice closes by updating the marker — including when the answer is "seen it, I want none of it".
- **`/crew:setup`** and the **configuration interview** (`standards/configuration-interview.md`): a fixed, versioned question set. Consults the repo first, asks at most two open questions per turn, confirms understanding in one line, shows what it will write, writes only what was confirmed, updates the marker. Never infers a capability the human can confirm in one line; never authors design-memory content on the project's behalf. "Nothing, thanks" is a complete outcome.
- **Behavioral eval set** (`evals/design/`): nine fixtures and a rubric that scores **agent behavior, never design beauty** — did it load the skill, declare capabilities, consult the registry or say it could not, enumerate the states, refuse a visual verdict without a render, stay out of a neighbouring role's authority. Human-run by design (paired runs with and without the skill); a rubric with taste criteria would be the plugin deciding how every project looks. Includes the routing fixture that catches the skill making UX absorb `data-experience-architect` or `frontend-architect` decisions.
- **Evidence receipt format** (documented, deliberately **not** a gate): anchored to the work item and tree state rather than a commit, recording **which states** were captured. A receipt an agent writes about its own work proves images exist, not that anyone looked — its value is making evidence reviewable by `qa-test-architect` and by the human. The hook that would validate it is deferred and is not sold as proof.

### Changed

- **Register reconciled across all 17 role docs and the baseline** — one canonical form, two rules: (1) **Scope** now distinguishes the scope of the *response* from the scope of the *inspection* — "the limit governs what you say, never what you look at; staying silent about a defect you noticed is a failure, not concision"; (2) the *plane that survives a stack change* rule gains its **third mode**: in handoff and implementation review, concrete identifiers (component, token, value, path, breakpoint) ARE the deliverable, and withholding them is an unimplementable handoff. `researcher` keeps its own response rules, unchanged.
- **Evidence seal** in the baseline and in every design deliverable: one closing line — what was loaded, which declared capabilities were used, what stayed unverified. It reports facts and **never scores quality**. This is also the channel by which an unrecognized capability gets named.
- **`ux-architect`**: the visual-evidence rule is now **capability-conditioned** instead of a blanket prohibition (which in practice guaranteed "code conformity" almost every time). Adds the design-memory and registry sections with their honest fallbacks ("reuse not verified", "no design memory declared"), the bounded self-critique step in the workflow, and the question-before-inference step. Delegates the method to the `design` skill rather than restating it.
- **`frontend-architect`**: the UX consultation trigger is widened beyond "a screen" to anything the user sees, understands, chooses or does, and now loads the `design` skill before consulting and before coding — without acquiring UX's authority.
- **`qa-test-architect`**: the **Design layer becomes independent by construction** — receives the specification and the evidence, never the designer's rationale; requires render evidence to rule on visual quality (otherwise the layer reports *not evaluated for visual quality*, never merged with code conformity); compares against the project's declared memory rather than its own preference.
- **`crew` meta-role**: gains **craft 3 — project configuration**, alongside governance and installation. Custodies the configuration interview, the evolution invariants and the migration registry.
- **`hooks/lib/config.js`**: now the single authorized interpreter for roles as well as guards, with the **evolution invariants written into its header** — an existing key never changes meaning · new fields are optional and no default may grant a capability · a migration accepts both shapes for one minor version, and retiring the old shape is a mandatory changelog entry · there is no per-section version (evolution is additive by construction; a global break would need a version for the whole file) · **no field is honored by a role if `normalize()` does not transport it**. Closed enums only where a role must know *how* to consume a capability (`registry.kind`, `capture.kind`); `viewports`, `checks.kind` and `sources.kind` are free labels with **no defaults** — form factors and tooling belong to the product, not the plugin.
- **`bin/init-project.sh`**: scaffolds `docs/design/` in both modes, writes `configuredWith` and seeds `design.memory` (the only capability seeded, because the scaffold creates the folder it points at). Everything else is left undeclared on purpose. Existing files, including an existing `crew.json`, are still never overwritten.
- **Human-voice rule** added to the canonical register (all 17 role docs), the session baseline, and — in full — the `writing` skill: bans the structural tells of generated text (negative parallelism, "from X to Y" sweeps, symmetric hedges, uniform rhythm, closing formulas, emoji, Title-Case headings) and treats trend-word lists as a weak, fast-decaying signal — structure is the durable defense. No single marker is treated as proof; reviews flag density, never one isolated tell. The em dash is deliberately not banned: weak marker, and the catalog's own house style.
- **`design.baseline` capability**: the fallback taste for questions the project's design memory does not answer — `{ "kind": "skill" | "doc", "ref": "…" }`, a skill a role loads or a document it reads. It exists because the honest fallback was incomplete: a project with a thin design memory got a truthful "not contrasted against anything" and generic output, with no way to say *fall back to this*. Strict precedence — memory outranks baseline and wins every conflict without discussion; the baseline is consulted only where the memory is silent, and named in the evidence seal whenever it was used. The plugin still ships no taste: the ref is always the project's. Undeclared behaves as before, except the admission now reads *"no memory and no baseline declared: the direction rests on the brief alone."* A `baseline` without a `ref` is treated as undeclared and named at session start. Adds interview block 8 (asked only when the memory is empty or thin, and never offering a menu of design systems), fixture F10 and rubric items P6/P7.
- **Severity in both review modes** (`design` skill): every finding in `implementation-review` and `visual-review` carries one — **blocking** (the surface fails its job for someone), **important** (it survives but degrades under real content, at a declared viewport, or repeats a rejected pattern), **refinement** (the absence costs nothing nameable). Two rules keep the scale readable: severity is bounded by the evidence (no render ⇒ nothing blocking on visual grounds, only a suspected defect to confirm), and inflation empties the scale (if everything is blocking, nothing is). An unsorted list of observations hands the triage back to the reader, which is the part the review exists to perform. Rubric items W8/W9.
- **Docs**: `configuration.md` (EN/ES) gains the design-capability reference in three columns — *what you declare · what it enables · what happens if you don't* — plus the evolution invariants, the marker, the receipt format and `/crew:setup`. New `migration-0.22.md` (EN/ES). `templates/AGENTS.md` and `templates/docs/INDEX.md` register the design skill and the design memory.

### Not changed

Stories, requirements, estimation tables and their guards, ADRs, work entries, the quality gate, `/crew:metrics` — untouched. No role added, merged or retired; no alias changed. The estimation block stays identical in all 17 roles: it applies to whoever takes a work item, whatever their role, and is guarded by hooks.

## [0.21.1] — 2026-07-15

### Changed

- **Estimation moved to its Scrum-correct moment** (process fix, reported by Julio while testing). A story is now authored WITHOUT the estimation table — hours are not the analyst's deliverable, and an estimation block in a functional artifact is an antipattern. Estimation happens at two levels: (1) **project level** — rough magnitude in the brief, before any story exists; (2) **planning level** — when a work item is taken for implementation, whoever executes ADDS the `## Estimation` table (milestones, estimated hours) before coding and records real timestamps during execution. The stories template drops the embedded table; the requirements template keeps it (its author is typically its executor). Guards, `/crew:metrics`, and the closure gate are unchanged — closing an implemented item with an incomplete table is still invalid, which is what now forces the planning step. Updated: stories/requirements/briefs templates, docs/AGENTS.md estimation discipline, templates/AGENTS.md, delivery-circuit (EN/ES), the estimation-discipline block in all 17 role docs, and the user docs (metrics, enforcement, using-crew, solo-quickstart, non-technical-roles — EN/ES).

## [0.21.0] — 2026-07-15

The improvements spec v1.4 (M1–M7), implemented in five phases. Migration guide for existing projects: [`docs/en/migration-0.21.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/en/migration-0.21.md) / [`docs/es/migration-0.21.md`](https://github.com/jircdev/crew-plugin/blob/v1.11.0/docs/es/migration-0.21.md).

### Added

- **Operating modes per repo** (`crew.json`, M1): `mode: solo|team`, `metrics`, `quality`, `ceilings` — written explicitly by `bin/init-project.sh` (new `--solo` flag scaffolds the minimal structure). A repo without `crew.json` behaves exactly like v0.19.1; the new defaults exist only as values the scaffold writes. Shared reader `hooks/lib/config.js`; all guards became mode-aware (solo: Closed items editable, no Stop closure check, estimation gate only with `metrics: true`).
- **Real-time timestamps guard** (`hooks/guard-timestamps.js`, M2): with `metrics: true`, newly written `Started`/`Finished` cells must match the machine clock (±15 min), carry a timezone offset, and keep `Finished ≥ Started` with `Actual hours ≤ wall-clock`. Instructive denies include the correct current time. The estimation table becomes a real-time log instead of a reconstructable report.
- **Metrics consumer** (`/crew:metrics` + `bin/metrics.js`, M2): per closed item lead time, execution time, estimated vs actual and deviation; aggregates (median, p90, by folder, by month); `--csv` writes `docs/work/metrics.csv`.
- **Pre-registered quality exemptions** (M3): machine-readable `crew:exempt` glob block in `docs/DEVIATIONS.md`, honored by the write-time guard and the commit gate — the exception is recorded with its rationale before hitting the wall.
- **Authoritative pre-commit quality gate** (M3): `bin/check-quality.sh` / `bin/check-staged.js` over staged files (same ceilings via shared `hooks/lib/ceilings.js`), installed by `init-project.sh` as `.git/hooks/pre-commit` (append, never overwrite); `--all` for CI. Covers agents and humans alike.
- **`writing` skill** (`skills/writing/`): the communication craft (ex communications-strategist role), loadable by any role when authoring a piece.
- **Six new doc pages** (EN+ES, M7): `configuration.md`, `enforcement.md` (every deny explained — guard messages now link it), `metrics.md`, `migration-0.21.md`, `solo-quickstart.md`, `non-technical-roles.md`.

### Changed

- **Quality gate default** (M3): scaffolded projects get `quality: "advise"` — notice at write time, hard stop at commit. `"enforce"` (v0.19.1 behavior) remains available and is the no-`crew.json` behavior. Per-kind ceiling overrides via `crew.json` `"ceilings"`.
- **Role catalog consolidated to 16 core + 1 extended + 1 skill** (M4/M5). Every absorbed Scope/Authority was transplanted, none dropped. Retired aliases answer with a redirect for one version:

  | Retired | Successor | Why |
  |---------|-----------|-----|
  | `PERF` performance-reliability, `REL` release-manager, `INFRA` atlas-deploy | `OPS` **platform** | Everything post-merge is one door |
  | `SC` spec-compliance | `QA` qa-test-architect (verdict mode) | "Well tested?" and "matches the spec?" are one conversation |
  | `WEB` web-strategist | `COM` commercial-strategist | The public web is commercial message |
  | `MOD` module-extension-architect | `SYS` system-architect | Extension contracts are architecture decisions |
  | `VIS` visual-identity | `UX` ux-architect (redesigned) | Visual taste needs one owner with an explicit mandate |
  | `CA` crew-architect + `INST` crew-installer | `CREW` crew | Governing the catalog and installing it: same owner |
  | `COMM` communications-strategist | `writing` skill | A horizontal craft, not a domain authority |
  | `DX` dx-architect | `API` (extended, opt-in) | Real only with a public API/SDK; removes DA/DX confusion |
  | `LEA` researcher | `RES` | Rename only |

- **UX role redesigned** (M4, evidence: the "Académico" case): taste mandate (owner of composition, density, hierarchy, elegance; qualitative vocabulary licensed), visual evidence rule (a design-quality verdict requires seeing the render — never start servers or open browsers by default; without a render, code conformity only, labeled as such), design participant (UI work consults UX before coding; trigger owned by the implementing agent — installed in the session baseline and `frontend-architect`).
- **Sticky prefix formalized** (M7): a versioned option of the activation protocol with canonical text owned by the `CREW` role — no longer free-text improvisation.
- **Docs restructured** (M7): roles-per-stage table lives only in `roles.md`; no hardcoded catalog counts in prose; `templates/AGENTS.md` no longer duplicates the quality numbers; canonical-language rule — Spanish is the source of truth, English the mirror updated in the same PR.
- **Models per role** (M6): `researcher` and `documentation-steward` run on sonnet (reconnaissance roles); judgment roles stay on opus.

## [0.20.0] — 2026-07-14

### Added

- **Customization guide for scaffolded docs** (`docs/en/using-crew.md` § "Customize the scaffolded docs", ES mirror in `docs/es/using-crew.md`). The plugin documented the scaffold (installer never overwrites) and the divergence mechanism (rule precedence, `DEVIATIONS.md` via `DOC` audit), but nothing told a project team HOW to customize its copies. The guide draws the line: **project surface** (placeholders, tool defaults such as the e2e tool in the stories template, project-specific sections, wording — edit your copy freely, no audit) vs. the **structural standard** (folder=nature taxonomy, lifecycle + `Status:` field, the Ready gate ≥1 test scenario, the hook-enforced estimation table, immutability, single source of truth — diverging requires a `DEVIATIONS.md` row via `DOC` audit). Includes the update story: plugin updates never touch scaffolded copies, template improvements do not arrive automatically, and the re-run `DOC` audit (or a manual merge) is the reconciliation path — no automated merge exists.
- **Point-of-use note in the stories template** (`templates/docs/stories/README.md` § Rules): Playwright is a scaffold default, not part of the standard — a project on a different e2e tool edits its own copy and keeps `AGENTS.md § Stack` in sync; the Ready gate is what is structural, never the tool.

### Changed

- Routing to the new guide: README documentation tables (EN root + `docs/es/README.md`) mention customization; the "Update the plugin" section of `installation.md` (EN/ES) now states that customizations survive updates and links the reconciliation path.

### Fixed

- **EN↔ES drift in `docs/es/README.md` § "Qué incluye".** The hooks bullet still described only the immutability guard (the estimation gate, code-quality ceilings, and the `Stop` closure check were missing) and the session-baseline bullet predated the 0.18.0 behavior-only trim. Both realigned with the root README.

## [0.19.1] — 2026-07-14

### Changed

- **Story anatomy now has a single canonical source.** `agents/functional-analyst.md` re-listed the story sections twice (Workflow step 3 and Deliverable format), and the Deliverable copy had already drifted from the template (`Dependencies` vs. `Depends on`; Estimation/Changes/Validation missing). Both spots now point to the project's `docs/stories/README.md` (scaffolded from `templates/docs/stories/README.md`) instead of reproducing the list — the template owns sections, lifecycle, and rules; agent docs reference it. Catalog rule going forward: an artifact's anatomy is enumerated once, in its scaffoldable template; role docs point to it. The craft-vocabulary line stays — it teaches how to speak, not the schema.

## [0.19.0] — 2026-07-13

### Added

- **Mandatory `Test scenarios` section in the story template**, authored by `FA` as input for `QA`'s end-to-end (Playwright) strategy. Stories carried acceptance criteria and abstract edge cases but nothing concrete for e2e testing. Each scenario is one runnable instance — a human-readable case name (never a Playwright identifier, since the analyst's user may be non-technical), low-level steps (user → screen → action → expected result), the real data it runs on, and the expected result. Distinct from `Edge cases` (which name conditions in the abstract); a `Test scenario` is a concrete instance that exercises them. Preserves the `FA`↔`QA` boundary: `FA` captures behavior in human terms, `QA` formalizes it into automated cases — the section is input to `QA`, not the test implementation. At least one scenario is now required to reach Ready.
- **Data-existence responsibility made explicit.** Each scenario names the concrete records it needs; the author is responsible for those records already existing in the database. No fixture/seed obligation is created for `QA` or the data roles.

### Changed

- Registered the new section across the anatomy repetitions: `agents/functional-analyst.md` (frontmatter description, Scope, Workflow, Authority boundary, Deliverable format, craft vocabulary — plus the behavior to *interview* the user for each scenario), `agents/qa-test-architect.md` (Authority and Role relationships now reflect consuming scenarios and formalizing them into e2e), `templates/docs/stories/README.md` (template block, Lifecycle, Rules), and both `templates/docs/guides/delivery-circuit.md` and `.es.md` (Analysis step, Ready gate). Enforcement kept in prose, not a hook: unlike the estimation table (structured, gated at the terminal Closed state), Ready is conferred by human PR approval a `PreToolUse` hook cannot observe, and scenario prose is not machine-checkable beyond a placeholder — a gate here would give false confidence at real maintenance cost.

## [0.18.0] — 2026-06-26

### Changed

- **Session baseline trimmed to behavior; process knowledge moved to pointers.** `standards/session-context.md` was inlining summaries of content that already lives in the project's scaffolded files (`standards/code-quality.md`, `docs/guides/delivery-circuit.md`) — paying that always-on token cost and diluting attention in every conversation, code-related or not. The baseline now carries only always-on behavior (conversation style, office rule, two modes, document craft) plus a one-block pointer to where delivery/estimation/history and code-quality rules live, read on demand. This makes the baseline consistent with the plugin's own principle ("conventions live in the repo, written once, read many").
- **Conversation style hardened.** The loophole "detail only when the conversation warrants it" let a technical topic license unrequested `file:line` dumps. Replaced with: default to a conceptual answer; code, file paths and `file:line` citations appear only when the user explicitly asks — a technical topic does not by itself license them.

### Added

- **Code-quality enforcement hook** (`hooks/guard-code-quality.js`, `PreToolUse` on `Edit|Write`). File-size ceilings from `standards/code-quality.md` were documented but never enforced — prose only. The hook denies an edit/write that would push a code file past its kind's line ceiling (component 150 / page 200 / hook 80 / service 150 / module 200 / test 250 / rust 300), pointing to a split. Kind detection is best-effort from path/name signals; ambiguous or non-code files fail open (allow). Only the deterministic line ceilings are enforced — function length, complexity and nesting stay with the doc and review, never faked in a hook.

## [0.17.0] — 2026-06-25

### Added

- New role **communications-strategist** (alias `COMM`, area Design & Experience): senior writing-and-communications lens that produces any written piece a target requires — brief, pitch deck, one-pager, essay, technical doc, speech, video script. Owns the craft of HOW a message is communicated (idea-force, narrative arc, audience segmentation, impact principles like the golden circle); never the domain content, which stays with the owning role. Boundary drawn against documentation-steward (repo doc structure), web-strategist (public marketing message), and commercial-strategist (manifesto authoring). Catalog grows from 24 to 25 roles; README/roles counts and alias table updated.

## [0.16.0] — 2026-06-24

### Changed

- **Dropped the Cursor coupling; `standards/` is now the canonical home for rules.** Cursor files are not read by Claude, yet the plugin wrongly named `.cursor/rules/*.mdc` as the canonical source. Removed `templates/.cursor/` entirely; the code-quality core moved to `templates/standards/code-quality.md`. `templates/AGENTS.md`, `standards/session-context.md`, and the `decisions`/`MAINTAINING` templates now point to `standards/`. Communication rules are self-canonical inside `AGENTS.md`; the redundant `general` ruleset was dropped. `bin/init-project.sh` scaffolds `standards/` instead of `.cursor/`.
- **Docs oriented to Claude Desktop.** `installation.md` (EN/ES) leads with the Desktop plugin manager and the two-command CLI (`claude plugin marketplace add` + `install`); the manual `settings.json` flow is demoted to "advanced", and the obsolete "not via `/plugin marketplace add`" warning is removed. Project bootstrap is now prompt-driven (`"set up the crew structure in this project"` → `crew-installer`) instead of a `bash init-project.sh` invocation.

## [0.15.0] — 2026-06-24

### Added

- **Bilingual documentation (EN/ES).** The plugin's own docs split by audience into `docs/en/` and `docs/es/`; the root `README.md` became a language picker. A Spanish translation of the delivery-circuit guide ships alongside the canonical English one.

### Changed

- **Why-first front door.** The README leads with the problem crew solves before any feature list (Golden Circle framing): a by-delivery-flow view of the catalog plus the by-area reference, role rows linked to their docs.
- **"Document craft" premise** added to the always-on `standards/session-context.md` baseline, so every authoring role serves its reader by default. Sharpened the WEB/DOC selection boundaries (README and developer docs are `documentation-steward` + `product-strategist`, never `web-strategist`). Added a plugin-removal section and a role-invocation explainer (slash command vs `ROLE:` prefix, global activation). Fixed a 23→24 role-count drift.

## [0.14.0] — 2026-06-24

### Added

- **`crew-installer` (`/crew:inst`)** — governance role that installs and activates the crew in a target chosen explicitly by the request. **Two scopes:** *project* injects the activation convention into the project's root `AGENTS.md` (scaffolding it from the template if absent, delegating to `bin/init-project.sh`); *global* injects the same convention as a delimited marked block into the user file `~/.claude/CLAUDE.md`, so the `ALIAS:` prefix works in every session without per-repo setup. The prefix (e.g. `SYS:`) makes the main agent *adopt* a role in the conversation — distinct from `/crew:<alias>`, which only *delegates* a one-shot task to a subagent. Scope is never inferred: the role asks before writing the user file. Idempotent — a re-run is a no-op, never a duplicate. Boundary: the installer *applies* the canonical activation form `crew-architect` owns and *lands* it into the chosen target; it never edits the plugin's shipped standard to change the convention for all consumers (that is `crew-architect` + `release-manager`), and judging the resulting documentation's coherence stays with `documentation-steward`.
- Catalog grows from 23 to 24 roles; README counts and alias table updated.

### Changed

- **Catalog organized by area.** The 24 roles are now grouped into six areas spanning the software development and management process — Business & Discovery, Product & Delivery, Design & Experience, Engineering & Architecture, Quality/Security & Operations, Governance & Meta. The `templates/AGENTS.md` alias table is split under per-area headings (source of truth for area assignment); the README gains a "Role catalog" index reflecting the same grouping. The informal "tier" wording in the README is reconciled to "area".

## [0.13.0] — 2026-06-20

Adds the business/discovery tier and a governance role, and reconciles the brief standard into a single narrative form.

### Added

- **`crew-architect` (`/crew:ca`)** — the meta-role that governs the catalog itself: evaluates whether a proposed role is justified (distinct + recurring authority, not an audience or a one-off), draws authority boundaries against adjacent roles, guards against overlap and over-design, and keeps role docs and plugin-wide standards consistent. The role to consult whenever the task is "change the plugin".
- **`commercial-strategist` (`/crew:com`)** — client-facing discovery: understands the client's real need, judges viability in business terms, separates worth-doing from wishful, and authors the project manifesto. The front door of a project, upstream of `product-strategist`.
- **`delivery-coordinator` (`/crew:coord`)** — coordinates the team "bubble": sequences which roles act when, surfaces and clears blockers, and protects the manifesto's intent through delivery. Coordination and sequencing only — never the technical, product, or release decisions.

### Changed

- **Briefs reframed as project manifestos.** The `docs/briefs/` standard moves from a strict bulleted 800-word sponsor-gate to **narrative prose, Why-first**, with a routing frontmatter block (`artifact`, `defined_by`, `audience`, `status`, `date`). A manifesto is a living draft during discovery and evolves by supersession after approval. Authored by `commercial-strategist` (client-facing) or `product-strategist` (internal product). `product-strategist`'s deliverable reference updated to match.
- Catalog grows from 20 to 23 roles; README counts and folder structure updated.

## [0.12.0] — 2026-06-19

### Changed

- Marketplace renamed `julio-crew` → `factory-crew`. **Breaking**: the install id changes from `crew@julio-crew` to `crew@factory-crew`. Consumers must update the `extraKnownMarketplaces` key and the `enabledPlugins` id in their `settings.json` and restart Claude Code.
- README rewrites the install guide as a dedicated "Installation" section: consumer flow (github source) vs author flow (directory source), copy-pasteable `settings.json` JSON with the exact keys, restart + verify step, and troubleshooting for the two field failure modes (wrong `marketplaces` key silently ignored; `directory` source not resolving for teammates).

### Fixed

- `marketplace.json` declared a stale plugin `version` (0.10.0); realigned to the package version.

## [0.11.1] — 2026-06-11

### Changed

- Work entry filenames standardize on dashes: `docs/work/YYYY-MM/YYYY-MM-DD-slug.md` (was `_slug`). Absorbed from rvd.ai, where ~550 historical entries already used the dash form; the Stop hook matched both all along.

## [0.11.0] — 2026-06-11

Lessons absorbed from the rvd.ai field audit: conventions without enforcement drift; audience and kind ambiguity creates parallel structures.

### Added

- `PreToolUse` hook `guard-estimation.js`: denies closing a story/requirement whose estimation table is missing rows or has empty Est. hours/Started/Finished/Actual hours; fails open.
- `Stop` hook `check-work-log.js`: when the project follows the standard (`docs/work/` exists) and there are commits today without a `docs/work/YYYY-MM/` entry dated today, blocks the stop once with a reminder; fails open.
- Kind-in-slug taxonomy: `NNN-bug-slug.md` (stories) and `NNN-audit-slug.md` (requirements) — filename is the taxonomy; no kind folders, no kind field. RFC-style ideas remain `proposals/`.
- Timestamp format for estimation tables: `YYYY-MM-DD HH:MM -ZZ:ZZ`, stamped from the clock (`date "+%Y-%m-%d %H:%M %z"`), never reconstructed.

### Changed

- `docs/guides/` scope clarified as builder/agent-facing only; end-user/product documentation is out of scope and gets its own location (e.g. `docs/product/`).
- Session baseline (`standards/session-context.md`) now states the ADR placement rule (status in header, no separate proposed folder), the kind-in-slug convention, and the timestamp format.

## [0.10.0] — 2026-06-10

### Added

- `docs/briefs/` layer: executive decision requests — the gate between idea and backlog for initiatives needing a non-technical sponsor's approval (CEO/CTO/client). Hard cap 800 words, one explicit ask, immutable after decision, sponsor declared in the ownership map. Wired into the delivery circuit as step 0 (sponsor gate), the taxonomy, the bootstrap script, and product-strategist's canonical deliverables.

### Changed

- All 20 agent `description` fields rewritten as delegation triggers (use-when + owns + boundary with sibling roles) so the main agent auto-delegates consistently.

## [0.9.0] — 2026-06-10

First publishable version.

### Added

- 20 role subagents (`agents/`) + 20 `/crew:<alias>` slash commands, conversational by default; deliverables only on explicit request. Caps per role: exact scope, short format, max 2 open questions, jargon glossing, token economy, no premature handoffs, consult-don't-defer.
- `functional-analyst` role (`/crew:fa`): requirements → stories with acceptance criteria → functional validation.
- Full `docs/` taxonomy templates: `stories/`, `requirements/`, `decisions/` (state-in-file, no pending folder), `proposals/`, `guides/delivery-circuit.md`, `work/` (evidence-never-truth contract), `DEVIATIONS.md`.
- Delivery circuit standard with chaining policy and role ownership map.
- Mandatory estimation tables (milestones, estimated vs. actual hours) embedded in work items.
- `SessionStart` hook: injects `standards/session-context.md` baseline into every session.
- `PreToolUse` hook: denies edits to existing `docs/work/` entries and Closed work items; fails open.
- Universal code-quality core (`templates/.cursor/rules/code-quality.mdc`) as suggestive defaults; project rules take precedence.
- Interop contract: `AGENTS.md` (open standard) as canonical agent context; `CLAUDE.md` as `@AGENTS.md` pointer.
- Documentation-steward audit protocol for onboarding existing projects (findings → owner decides → DEVIATIONS + precedence written into AGENTS.md).
- Roles inherit all tools (search/edit code) gated by specs-before-code; `researcher` stays read-only.
