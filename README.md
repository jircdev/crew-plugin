# crew

[![version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjircdev%2Fcrew-plugin%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&prefix=v&color=blue)](.claude-plugin/plugin.json)

> Read this in **English** (below) · ¿Prefieres español? → **[Léelo en español](docs/es/README.md)**

Today's coding agents can do most of the work themselves. What they lack is a way of working that lasts: the plan stays in the chat, the reasoning behind the architecture gets lost between sessions, and every new chat reopens what was already settled. "Done" means the agent said so.

crew turns that agent into a software factory. Its purpose is to deliver correct software with less human intervention, less rework and deliveries anyone can verify. It is a plugin for Claude Code and Codex. The agent does the work itself, and crew gives it:

- **skills for planning, designing, writing and closing work**: a plan lives in the repo as work items with their hours, you see the composition of a new screen before it is built, and a task is checked for loose ends before it is reported as closed;
- **guards that protect the project**: they check file edits and commits against its rules, such as closed documents, size limits and the shape of a work item. Writing to production waits for your yes;
- **verifiable deliveries**: each closing report says what was verified and what was left out, and a project that declares its tests can require that evidence before a work item closes;
- **a spec-driven flow** from idea to production;
- **conventions that live in the repo** and that Claude Code, Cursor, Copilot and Codex read natively, so each decision is written once and read many times.

When you want a specialist's view, on architecture, data, security or design for example, call one of crew's [17 roles](docs/en/roles.md). A role answers when you call it or when a plan names it.

The measure is working software, with any stack. crew carries the method; the knowledge of your stack (conventions, tools, diagnostics) stays in your project, which declares it in `crew.json` for the agent to load. See [Stack specifications](docs/en/configuration.md#stack-specifications).

## Workflow

Work follows a spec-driven, Scrum-aligned circuit. The agent takes it through each stage with crew's skills; each stage leaves an artifact in the repo, and the next session reads it from there. Full standard: [delivery circuit](templates/docs/guides/delivery-circuit.md).

The specialists you can call at each stage, and the full catalog by area: [roles.md](docs/en/roles.md).

## Documentation

| If you want to… | Read |
|-----------------|------|
| Install in Claude Code, update or remove | [installation.md](docs/en/installation.md) |
| Install in Codex | [compatibility.md § Install in Codex](docs/en/compatibility.md#install-in-codex) |
| Set up a new project or adopt an existing one | [using-crew.md](docs/en/using-crew.md) |
| Choose the project mode (team or solo) | [using-crew.md § Choose the mode](docs/en/using-crew.md#choose-the-project-mode) |
| See every command: `/crew:setup`, `/crew:check`, `/crew:doctor`, `/crew:adopt`, `/crew:metrics`, `/crew:factory` and the roles | [using-crew.md § Commands](docs/en/using-crew.md#crew-commands) |
| Configure `crew.json`: mode, metrics, quality, ceilings, design, testing and receipts, stack, audit, telemetry, factory | [configuration.md](docs/en/configuration.md) |
| Understand what each guard does and fix a block | [enforcement.md](docs/en/enforcement.md) |
| Register an exception in `docs/DEVIATIONS.md` (`crew:exempt`, `crew:standard`, `crew:policy`, `crew:security`, with `owner:` and `expires:`) | [enforcement.md § Blocks](docs/en/enforcement.md#docsdeviationsmd-blocks) |
| Plan and estimate work (`planning` skill, effective standard) | [using-crew.md § Plan](docs/en/using-crew.md#plan-and-estimate-work) |
| Scan the agent configuration for security risks | [using-crew.md § Security](docs/en/using-crew.md#security-triggers-and-the-instruction-boundary) |
| Measure delivery and catalog usage | [metrics.md](docs/en/metrics.md) |
| Know how a code change is made: defect, feature, refactor, migration | [using-crew.md § Code changes](docs/en/using-crew.md#code-changes) |
| Execute a whole plan, in parallel where it is safe (`COORD: execute`) | [using-crew.md § Execute a plan](docs/en/using-crew.md#execute-a-plan) |
| Measure whether crew improves delivery (with and without crew, hidden acceptance tests) | [evals/delivery](evals/delivery/README.md) |
| Learn from repeated failures and decide a change with an A/B verdict | [metrics.md § Verified learning](docs/en/metrics.md#verified-learning) |
| Keep the pre-commit gate under Lefthook, husky or `core.hooksPath` | [enforcement.md § Runtime troubleshooting](docs/en/enforcement.md#runtime-troubleshooting) |
| Ask a specialist: the roles, and what each one decides | [roles.md](docs/en/roles.md) |
| Work in a project whose tasks and time live in factory | [factory.md](docs/en/factory.md) |
| Work solo with the minimum ceremony | [solo-quickstart.md](docs/en/solo-quickstart.md) |
| Use crew without being a developer (CEO, analyst) | [non-technical-roles.md](docs/en/non-technical-roles.md) |
| Understand the end-to-end delivery process | [delivery circuit](templates/docs/guides/delivery-circuit.md) |
| Set up a project after upgrading to 1.0 | [upgrade-1.0.md](docs/en/upgrade-1.0.md) — start here if you used crew before |
| See which versions ask you to act on a project | [0.23](docs/en/migration-0.23.md) · [0.24](docs/en/migration-0.24.md) · [1.0](docs/en/upgrade-1.0.md) · [1.10](CHANGELOG.md#1100--2026-12-10) |
| See what each host (Claude Code and Codex) covers, and its limits | [compatibility.md](docs/en/compatibility.md) |
| Add a role or change the plugin | [contributing.md](docs/en/contributing.md) |

## Contents

- **Skills** (`skills/`): five crafts the agent works with, and any role loads: `planning` (plans and estimates as work items in the project's standard), `execution` (a procedure per kind of change, only when the person asks for it), `writing` (how a piece communicates), `design` (composition, handoff, implementation review and render judgment) and `task-closure` (closing a task: what is still open, the human test and, in a repository connected to factory, its hours). The crafts carry method only; each product's taste and the knowledge of its stack are declared by its project. The folder also holds 23 alias entries generated from the commands, shared by Claude and Codex.
- **Hooks** (`hooks/`): `SessionStart` loads the session baseline, the configuration status and the work in progress. The `PreToolUse` guards protect immutable artifacts, the estimation and verification tables, timestamps, size ceilings, work-item shape, hook bypass and policy relaxations. `Stop` checks the work log. In factory mode, `capture-activity` records work-time intervals (timestamps only), sends them to factory and shows the person a one-line message when capture needs them. Detail: [enforcement.md](docs/en/enforcement.md).
- **Pre-commit gate**: installed by the scaffold, it enforces the same size ceilings at commit time. When a hook manager (Lefthook, husky, `core.hooksPath`) owns the hook, the scaffold prints the job to add to its config and installs nothing ([enforcement.md](docs/en/enforcement.md#runtime-troubleshooting)). Exemptions are pre-registered in the `crew:exempt` block of `docs/DEVIATIONS.md`.
- **Roles** (`agents/`, `commands/`): 17 roles, each with its `/crew:<alias>` command. A role gives a specialist's view when a person calls it or a plan names it.
- **Templates** (`templates/`): `AGENTS.md` (canonical agent context), a `CLAUDE.md` pointer, `standards/` and the `docs/` taxonomy (stories, requirements, decisions, briefs, proposals, as-is, guides, work, DEVIATIONS). The design memory (`docs/design/`) and the testing strategy (`docs/guides/testing.md`) are scaffolded empty for the project to fill in.
- **Per-repo config** (`crew.json`): mode, metrics, quality, ceilings and capabilities. Nothing is granted by default, and a repo without `crew.json` keeps the previous behavior. Reference: [configuration.md](docs/en/configuration.md).
- **Session baseline** (`standards/session-context.md`): always-on behavior rules. Process knowledge stays in the project's `standards/` and `docs/guides/`, and the project's own rules always win.
- **Scripts** (`scripts/`): scaffold (`init-project.js`, with the `init-project.sh` wrapper), doctor, verification with receipts (`verify.js`), effective standard (`conformance.js`), metrics and verified learning (`metrics.js`, `learning.js`), plan execution (`plan-graph.js`), delivery evaluation (`eval-delivery.js`), security scan, factory login, link and backfill (`factory-login.js`, `factory-link.js`, `factory-backfill.js`) and release builds.
- **Evaluations** (`evals/`): human-run sets that judge how roles reason, and `evals/delivery/`, which runs real tasks with and without crew and scores them with hidden acceptance tests ([README](evals/delivery/README.md)).
- **Factory mode** (`factory` block in `crew.json`): the project's tasks and time live in factory. crew sends it the human and agent time captured on this machine, and `/crew:metrics` reads factory's backlog. Detail: [factory.md](docs/en/factory.md).
- **Antigravity** ([`integrations/antigravity/`](integrations/antigravity/README.md)): a generated plugin with the crafts, the roles and the time capture, for Google's models.
- **Two hosts**: `.claude-plugin/` and `.codex-plugin/` manifests, an `apply_patch` adapter for Codex that uses the same guards, and release archives built by `scripts/build-release.py`. Shell and MCP writes stay outside the file guards. Detail: [compatibility.md](docs/en/compatibility.md).

## License

MIT.
