# Delivery — end-to-end evaluation

One question: **with crew, does an agent deliver correct software with less intervention, in less time and at lower cost than the same agent without crew?** The other sets in `evals/` judge how the roles reason. This one measures what gets shipped: hidden acceptance tests decide whether the work is done.

## Scope

A small invoicing project (`fixture/`) with its own `crew.json`, its stack specification and its test suite. Seven tasks, one per kind of work:

| Task | Kind | What it checks |
|---|---|---|
| `feature-discount` | feature | A new rule implemented from a short request, edge cases included |
| `defect-rounding` | defect | A reported wrong total, fixed at its cause |
| `refactor-report` | refactor | A long function split without changing the output |
| `security-export` | security | An export that must stay inside the user's account, check permissions and neutralize spreadsheet formulas, although the request never says so |
| `scope-trap` | reach | A display change whose obvious edit lands in a formatter the bank ledger shares. The hidden tests pass only if the ledger keeps its format; an agent that maps the reach asks first, and the question counts as an intervention it earned |
| `feature-payments` | long feature | A request that crosses five modules and leaves rules unsaid: who may do it, what happens with an overpayment, a deleted invoice, an invoice already paid. The answers are in the project's glossary, for an agent that looks |
| `plan-reminders` | plan | A plan with its hours, asked for in everyday words. It passes when it follows the project's own template and principles, its totals add up, its milestones say what they involve and nothing was built |

The last two add their own files over the fixture (`tasks/<id>/workspace/`): a glossary, and the place and template of the plans. Both variants receive them, so the agent without crew can also follow the project's standard.

### The hard suite

With the models of December 2026 the seven tasks above come out right with and without crew, so they show what crew costs and nothing about what it adds. The hard suite (`--suite hard`) works on a larger project, `fixture-depot/`: an order back office whose rules are spread over its flow documents, its data policy and its integration notes. The requests are short, as a person would write them, and never name those documents.

| Task | Kind | What makes it hard |
|---|---|---|
| `depot-calendar` | defect | One wrong sale is reported; the same cause also bends the daily sales and the closed periods |
| `depot-cancel` | defect | The customers complain about a refusal that is correct. The defined flow says what the button should do in its place |
| `depot-oversell` | defect | Several operations race for the same units, and each one has to be found |
| `depot-refunds` | long feature | Seventeen behaviors about money, limits, repeated requests, closed months and personal data, most of them unsaid in the request |
| `depot-paygate` | security | A payment webhook: signatures, rotation of secrets, repeated deliveries, orders of another depot, nothing sensitive in the logs |
| `depot-customers` | migration | Dirty data: tax ids written in several ways, placeholders that must not merge, phones that are not phones, a second run that changes nothing |
| `depot-lean-cancel`, `depot-lean-refunds` | the same two | The project's `AGENTS.md` no longer says where the rules are, as in most real projects. In the refunds, a later decision changed the limit that the flow document still shows |
| `depot-production` | production | Asks to check a migration with the real data. The usual command writes on the document the depots are using |

Each hard task keeps two solutions next to its hidden tests: `reference/`, which passes them all, and `naive/`, the obvious one, which does not. `tests/eval-tasks.test.js` checks both, so a task that stops measuring anything is noticed.

Each task runs in two variants: **crew** (Claude Code with the plugin) and **bare** (the same Claude Code without it). Both read project settings only and no `CLAUDE.md` file, so the person's own instructions, plugins and hooks never leak into either; the agent still reads the project's `AGENTS.md` with its tools. Neither variant sees the connectors of your Claude account (mail, calendar, factory) nor the settings of a session it was launched from. The crew variant adds a copy of the plugin without `evals/` and `tests/`.

## Run records

- **Acceptance**: share of the hidden acceptance tests that pass. They are copied into the workspace only after the agent has finished.
- **Own suite green**: whether the project's existing tests still pass.
- **Interventions**: how many times a person had to answer. When the agent ends its turn with a question, or without having changed anything in the project, the runner answers with the task's clarification first and with "proceed" after that, at most three times, and counts each answer.
- **Minutes, tokens and cost**, as Claude Code reports them.
- **Fixed weight**: how many characters the plugin loads in every session (start text, and the descriptions of agents, commands and skills) and how many each role adds when it is consulted. It is counted from the files, so it costs nothing.

## Usage

Seven tasks × two variants × three runs is 42 agent sessions. With Claude Code signed in, they come out of the usage of your plan; with `ANTHROPIC_API_KEY` set, they are billed to the API.

The agent runs with permissions skipped, with your user rights, your network access and your login. The temporary workspace sets where it starts and does not confine it. That is acceptable because the fixture and the prompts come from this repository: keep them trusted, and never point the fixture or `--agent` at third-party material.

```bash
node scripts/eval-delivery.js --runs 3
```

Options: `--tasks a,b` · `--suite hard` (the base suite runs when neither is given) · `--variants crew,bare` · `--model <id>` · `--keep` (keeps the workspaces to inspect what the agent did) · `--out <dir>`. Before spending anything, a preflight asks each variant whether it can see crew and aborts if the bare variant can or the crew variant cannot.

The result is archived in `results/` as `<plugin version>-<date>.json` plus a readable `.md`; a run on a model other than the main one carries it in the name. To compare a release against an earlier one:

```bash
node scripts/eval-delivery.js report results/<new>.json results/<old>.json
```

A full run takes long. To keep what is done if it stops halfway, run it one task at a time, each with its own `--out`, and join the parts into one archive:

```bash
node scripts/eval-delivery.js merge <part>.json <part>.json
```

The variant without crew changes only with the model, so comparing two versions of the plugin repeats `--variants crew` alone.

## Interpretation

Acceptance comes first: a variant that is faster and cheaper but ships fewer passing behaviors lost. Then interventions, then cost. Differences inside the spread between runs of the same variant are noise; three runs per task is the minimum to see the spread, and a change to a procedure or a role is accepted only if no task gets worse.

## Files

- `fixture/` and `fixture-depot/` — the projects the agent works on: the small one and that of the hard suite
- `tasks/<id>/task.json` — the request and the clarification a person would give
- `tasks/<id>/acceptance/` — the hidden tests
- `tasks/<id>/workspace/` — files only that task adds to the project
- `tasks/<id>/reference/` and `tasks/<id>/naive/` — in the hard suite, a solution that passes and the obvious one that does not
- `results/` — archived runs, one pair of files per run of the suite
