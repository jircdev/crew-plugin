# Contributing & maintenance

For shared Claude/Codex entry points, generation checks and packaging, see
[compatibility maintenance](compatibility.md#tests-and-maintenance). Edit canonical
roles and commands, then run `node scripts/sync-codex.js`; CI checks for drift.

## Folder structure

```
crew-plugin/
├── .claude-plugin/
│   ├── plugin.json
│   └── marketplace.json
├── .codex-plugin/plugin.json # Codex manifest, derived from Claude's
├── agents/
│   ├── product-strategist.md
│   ├── functional-analyst.md
│   ├── system-architect.md
│   ├── ...                   # one file per role
├── commands/
│   ├── prod.md
│   ├── fa.md
│   ├── sys.md
│   ├── ...                   # one file per alias
├── skills/                   # 23 generated alias entries + 5 crafts any role loads
│   ├── planning/SKILL.md     # plans and estimates as work items, in the effective standard
│   ├── execution/SKILL.md    # a procedure per kind of code change, on request
│   ├── task-closure/SKILL.md # how a task closes, with its hours
│   ├── writing/SKILL.md      # how a piece communicates
│   └── design/SKILL.md       # how to shape, hand off, review and judge an interface
├── hooks/
│   ├── hooks.json            # registers the plugin hooks
│   ├── session-start.js      # SessionStart: baseline, configuration status and work in progress
│   ├── guard-immutable.js    # PreToolUse: deny edits to immutable artifacts
│   ├── guard-estimation.js   # PreToolUse: estimation and verification tables complete before close
│   ├── guard-timestamps.js   # PreToolUse: real-time Started/Finished cells (metrics)
│   ├── guard-code-quality.js # PreToolUse: code-quality ceilings (advise/enforce)
│   ├── guard-shape.js        # PreToolUse: work-item shape against its effective standard
│   ├── guard-shell.js        # PreToolUse: hook bypass and destructive commands
│   ├── guard-policy.js       # PreToolUse: relaxations of crew.json and host settings
│   ├── guard-production.js   # PreToolUse: asks before a call that names production
│   ├── guard-archive.js      # PreToolUse: closure check before a session is archived
│   ├── nudge-offrepo-plan.js # PreToolUse: notice for plans published outside the repo
│   ├── nudge-scope.js        # PostToolUse: notice when a change outgrows its size
│   ├── nudge-declare.js      # PostToolUse: asks to declare the edited item's factory activity
│   ├── nudge-closure.js      # PostToolUse: after a commit, asks whether it closes the task
│   ├── nudge-reach.js        # PreToolUse: notice when an edit leaves the session's area; ask on scope.protected
│   ├── capture-activity.js   # work-time capture in factory mode
│   ├── role-context.js       # SubagentStart: what every role shares
│   ├── record-usage.js       # catalog usage, opt-in per person
│   ├── precompact-reminder.js # PreCompact: open milestones before compaction
│   ├── codex-pre-tool.js     # apply_patch adapter for Codex
│   ├── antigravity.js        # event adapter for Antigravity
│   ├── check-work-log.js     # Stop: session closure check
│   └── lib/                  # shared readers; config.js is THE authorized crew.json interpreter (evolution invariants),
│                             # stack.js reads `stack`, code-state.js fingerprints the code for receipts, criteria.js checks AC<n> coverage
├── integrations/codex/README.md  # transport adapter for Codex
├── integrations/antigravity/README.md  # how crew is installed in Antigravity, and its limits
├── migrations.json           # which versions require action (drives the startup notice)
├── standards/
│   ├── session-context.md    # always-on session baseline (suggestive defaults)
│   ├── role-context.md       # what all the roles share
│   └── configuration-interview.md  # the fixed question set /crew:setup follows
├── evals/                    # human-run sets: design, planning, security, review, brownfield, routing, conversation
│   ├── delivery/             # end-to-end set run by scripts/eval-delivery.js: crew against no crew, hidden acceptance tests
│   └── design/               # fixtures + rubric: scores agent behavior, never taste
├── templates/
│   ├── AGENTS.md             # canonical agent context (precedence, ownership map, interop)
│   ├── CLAUDE.md             # thin @AGENTS.md pointer
│   ├── standards/
│   │   └── code-quality.md   # universal core (suggestive; project rules win)
│   └── docs/                 # taxonomy seeded into consumer projects (incl. design/)
├── scripts/
│   ├── init-project.js       # scaffold + crew.json + install record (init-project.sh wraps it)
│   ├── doctor.js             # /crew:doctor — diagnose, repair, uninstall
│   ├── conformance.js        # effective work-item standard and --check
│   ├── verify.js             # /crew:check — declared test commands, receipts
│   ├── check-supply-chain.js # hidden characters and personal paths in shipped files
│   ├── metrics.js            # /crew:metrics report (catalog-usage.js for `catalog`, learning.js for `learning`)
│   ├── learning.js           # verified learning: record, retro, A/B compare
│   ├── plan-graph.js         # what a plan can start now, batches without shared paths, integration gate
│   ├── eval-delivery.js      # delivery evaluation runner (evals/delivery)
│   ├── sec-scan.js           # security scan of the agent configuration
│   ├── sync-codex.js         # generates the alias skills for Codex
│   ├── build-release.py      # release archives and Codex catalog
│   ├── check-quality.sh      # pre-commit quality gate (installed by init)
│   ├── check-staged.js       # what the gate runs: staged files, or every tracked one with --all
│   └── lib/                  # hook-manager.js (Lefthook, husky, core.hooksPath), eval-*, learning-*, plan-items, doctor checks
├── docs/                     # this plugin's own documentation
│   ├── en/                   # English sub-docs (roles, install, usage, contributing)
│   └── es/                   # Spanish (full README + sub-docs)
├── LICENSE
└── README.md                 # canonical English README (ES → docs/es/README.md)
```

## Updating the plugin

Roles and templates evolve. To propagate changes to consumers:

1. Edit the relevant file in `agents/`, `commands/`, `skills/`, or `templates/`.
2. Bump `version` in `.claude-plugin/plugin.json` **and** `.claude-plugin/marketplace.json` — they must match.
3. Add the changelog entry.
4. Add a `migrations.json` row **if and only if** the version requires the consumer to act. Everything additive or opt-in is `required: false` and must not notify — a startup notice that fires for things nobody has to do is a notice nobody reads.
5. Regenerate with `node scripts/sync-codex.js`, run
   `node scripts/check-supply-chain.js`, `node --test "tests/*.test.js"`
   and `python tests/release-test.py`,
   and validate both manifests. For host integration changes, also run the
   [isolated runtime smoke](compatibility.md#tests-and-maintenance).
6. Commit and push; wait for Windows/Linux CI. Tag that commit as `vX.Y.Z`.
   Build with `python scripts/build-release.py --output work/release-X.Y.Z`
   and attach all files in `assets/` to the GitHub release for that tag.
   The builder checks Claude/Codex/catalog versions and refuses existing targets.
   Claude's `.plugin` and `.zip` contain identical ZIP bytes; the Codex ZIP
   contains a local catalog and generated plugin copy. `SHA256SUMS` identifies
   the published bytes. These outputs are not independent sources to maintain.
7. Consumers run `/plugin update crew@factory-crew` in Claude or follow
   [Codex updates](compatibility.md#verify-and-update). Author/local installs
   consume the working tree: pull and regenerate before starting a new session.

For template changes, existing projects must re-run `scripts/init-project.sh` (which skips existing files) or merge the new template manually.

### Changing the `crew.json` contract

`hooks/lib/config.js` is the **single authorized interpreter** — for guards and for roles alike. Its header carries the evolution invariants and they are binding: an existing key never changes meaning · new fields are optional and no default may grant a capability · during a migration both shapes are accepted for one minor version, and retiring the old shape is a mandatory changelog entry · there is no per-section version · **no field may be honored by a role if `normalize()` does not transport it**.

Two consequences. A role reading `crew.json` directly would create a second interpretation of the same contract — that is the drift the invariant exists to prevent. And the reader, the [configuration reference](configuration.md) and `migrations.json` move in the **same change**, never in a follow-up: the cheapest mechanical check that would close this permanently is verifying that every capability the reader knows appears in the docs.

## Maintenance

- **Adding a new role**: drop a new `agents/<name>.md` (with frontmatter), a new `commands/<alias>.md`, and add a row to the matching **area** in the `templates/AGENTS.md` alias table — then list it under that same area in [`roles.md`](roles.md) (and its Spanish counterpart in `../es/roles.md`). The grouped alias table in `templates/AGENTS.md` is the source of truth for area assignment; the `roles.md` catalog is its index. Name and alias must follow the [naming and alias rules](#naming-and-alias-rules) below. It pins no model: it runs on the one of the conversation that calls it. What every role shares goes in `standards/role-context.md`, never copied into the role. `tests/catalog.test.js` fails until every surface is registered: a red catalog test means the role is not added yet.
- **Adding a skill**: a craft every role needs is a skill: it is loaded inside a role's work and owns a *how*; decisions stay with the roles. Drop `skills/<name>/SKILL.md` with a `description` precise enough to fire on the real trigger (that description *is* the activation mechanism), then register it in the skills block of `templates/AGENTS.md`, in both `roles.md` and in the crafts list of `agents/crew.md` (the catalog test reads it). A skill must carry method only: a value, palette, scale, style name or library baked into a skill is the plugin deciding for every consumer project.
- **Renaming or retiring a role**: a catalog decision that goes through the `CREW` meta-role, never a casual edit. Aliases are a shared vocabulary; any alias change ships with a one-version redirect (see below).
- **Stack-specific rule**: keep it in the consumer project's own `standards/` or `AGENTS.md`, or in the stack specification it declares in `crew.json`, never in the plugin. The catalog test rejects framework names in roles, crafts, the session baseline and the templates.
- **Changing a role, a craft or a procedure**: run the delivery evaluation before the release (`node scripts/eval-delivery.js`, see [`evals/delivery/README.md`](../../evals/delivery/README.md)) and compare it with the last archived result. A change ships only if no task gets worse.
- **Editing the docs**: every human doc is bilingual, with Spanish as the source of truth and English as the mirror (see [canonical language](#canonical-language) below); `templates/docs/guides/delivery-circuit.md` has a Spanish twin `delivery-circuit.es.md` that must move with it. The agent role files, the rest of `templates/`, and the session baseline stay English (the canonical machine layer).

## Naming and alias rules

The role catalog — names, aliases, merges, retirements — is custodied by the `CREW` meta-role; every catalog change goes through it.

- **Name = function, always.** A role is named for what it does (`system-architect`, `qa-test-architect`). Zero codenames.
- **Alias shape**: 2–5 uppercase letters, unique across the catalog. No alias may be a prefix of another, and avoid edit-distance-1 pairs within the same area. `DA`/`DEA` is a deliberate exception, accepted with eyes open: both were established, and `DEA` earned its place with case evidence.
- **Alias changes ship with a redirect.** A renamed or retired alias keeps redirecting to its successor for one version, then disappears.

## Canonical language

An editorial decision, driven by the real audience of `docs/`: **Spanish is the source of truth**, English is the mirror — updated in the same PR, never later. Structural parity between the `docs/en/` and `docs/es/` trees (same files, same section skeleton) is verified by the `CREW` meta-role. `tests/release-test.py` mechanically checks that both trees have the same files and that `compatibility.md` and `contributing.md` have the same headings.
