# Stories — Functional work items

Units of user-observable behavior with verifiable acceptance criteria, authored by functional analysis (`FA` role). The functional half of the backlog; [`../requirements/`](../requirements/README.md) is the technical half.

## Structure

```
docs/stories/
└── <feature>/                # kebab-case English
    ├── README.md             # feature context (1 line) + story index + recommended order
    └── NNN-slug.md           # one story; numbering restarts per feature
```

**Kind lives in the slug.** A defect against existing behavior is `NNN-bug-slug.md` — same template, same lifecycle, the narrative states expected vs. observed. No kind folders, no kind field: the filename is the taxonomy (greppable, visible in listings). An RFC-style idea is not a story kind — it goes to [`../proposals/`](../proposals/README.md) until someone owns it.

## Lifecycle

```
Draft → Ready → In progress → Delivered → Validated → Closed
```

- **Draft** — being written; may contain open questions.
- **Ready** — criteria complete and unambiguous, and at least one **Test scenario** captured for `QA`; an implementer can start without coming back. Stories enter the repo via PR approved by the product owner — that approval is what makes them Ready.
- **In progress** — a dev took it; branch noted in the header.
- **Delivered** — implementation merged; functional validation pending.
- **Validated** — analyst walked the written criteria against actual behavior; per-criterion verdict recorded in the **Validation** section.
- **Closed** — full pass. From here the file is **immutable**; new work is a new story.

The `Status` line holds the lifecycle word alone, in English; the branch, dates and notes go in **Changes**. Older spellings such as `Delivered — …`, `Delivered (…)`, `Entregado` or `Entregada` are still read as Delivered.

Until Closed, the story is editable. Any criteria change after In progress is logged in the **Changes** section with date and reason — the implementer must be able to see the target moved.

## Rules

- The story defines behavior, never technical decisions. If implementation requires a decision with trade-offs, that is an ADR in `decisions/`, linked under Dependencies.
- Every story reaching Ready carries at least one **Test scenario** — a concrete, data-backed walkthrough that is input for `QA`'s end-to-end strategy. The author confirms the data each scenario references already exists in the database; the story does not create fixtures or seed data (that is the author's responsibility, not `QA`'s or the data roles').
- **The story names no test tool.** The harness this project uses is declared once, in `crew.json` `testing.e2e`, and read from there by every role — a tool named inside a functional artifact drifts the day the tool changes. What is structural here is the Ready gate (≥1 test scenario); *how* each scenario gets verified is written at planning, in the work item's `## Verification` table (see [`../guides/testing.md`](../guides/testing.md)).
- **The human test is written at planning too.** When the person tries behavior in their agentic time, each `manual` row of the story's `## Verification` has its entry in a `## Human test` section (setup, numbered steps, expected result), with the shape in [`../requirements/README.md`](../requirements/README.md#rules). A Test scenario above can be its starting point.
- The tracker (if any) holds only: link to this file, state, assignee. On any discrepancy, **this file wins**.
- **A story is authored without estimation** — hours are not the analyst's deliverable, and an estimation block in a functional artifact is a process antipattern. Estimation happens at **planning**: when the story is taken for implementation, whoever executes adds the `## Estimation` table (milestones estimated in two models, without AI and agentic, with the person's review inside the agentic model, closed by a **Total** row; columns in the requirement template) before coding and records real start/finish per milestone during execution. Closing a story without a complete table is still invalid (see [`../AGENTS.md`](../AGENTS.md#estimation-discipline-mandatory)).
- **Factory mode** (when `crew.json` declares `factory`): the story keeps the spec and the criteria; the activity (estimate, state, time) lives in factory. Link it with a header line `- **Factory activity:** <uuid>`, or let factory's story sync write its `<!-- factory:start -->` block under the header; either replaces the `## Estimation` table as the closure requirement. The story goes to factory when it reaches Ready, under the folder's module unless the header names another with `**Module:**`; its milestone rows stay in this file. Each `Status` change is mirrored on the factory activity (equivalence in the plugin's `docs/en/factory.md`).
- **Standard labels** (optional): the header line `- **Requires:**` says what the story needs outside development, from this closed list. `go-live`: it is built and tested without this, but the product cannot go to production until it is resolved; it does not hold development. `legal`: it waits for a legal opinion or text. `client`: the client has to validate, decide or deliver something before the story can close. Projects that write in Spanish use `producción`, `legal` and `cliente`. A label may name what it waits for: `go-live (P-33) · client (P-05)`. Whoever writes the story sets the labels and whoever resolves the need removes them; a project with its own register of pendings may generate the line from it. A label informs: it never changes a `Status` and no gate reads it. Where a story is built is not a label: that is `**Surfaces:**`.
- **A story is authored without a verification table either** — for the same reason. The analyst owns *what* must be true (criteria) and *one concrete run of it* (test scenarios); the level, the harness and the artifact are decided at planning by whoever executes, in a `## Verification` table added next to the estimation. The two tables never restate the scenario: they reference it by its human-readable name.

## Story template

```markdown
# NNN — Short title

- **Status:** Draft | Ready | In progress | Delivered | Validated | Closed
- **Feature:** <feature> ([README](README.md))
- **Date:** YYYY-MM-DD
- **Branch:** (on In progress: `story/<feature>-NNN-slug`)
- **Depends on:** (stories or ADRs that must land first, each as a link with its title: `[Title](NNN-slug.md)`; "None" if none)
- **Size:** (optional) trivial | small | standard | large
- **Blocked:** (optional) owner — what is needed; only while waiting on a person's decision, removed when answered
- **Factory activity:** (optional) factory mode only: the activity's uuid
- **Module:** (optional) factory mode only: the factory module, when it is not this folder
- **Surfaces:** (optional) where it is built, e.g. server · web · app
- **Done on:** (optional) the surfaces where it is already built
- **Covers:** (optional) the codes of the requirements it covers, e.g. RQ-02, RQ-18
- **Requires:** (optional) standard labels: go-live · legal · client

## Narrative

As a (actor), I want (behavior), so that (outcome).

## Acceptance criteria

1. (Observable and verifiable by using the product, without reading code.)
2. ...

## Must not

- (Behavior that must never happen, each with how it is checked — e.g. "Must not email a rejected applicant · checked by: scenario *Rejected applicant gets no email*". Write "None" when nothing applies; an empty section reads as unconsidered.)

## Edge cases

- (Empty states, limits, permissions, error paths the happy path hides.)

## Test scenarios

Concrete, data-backed walkthroughs that exercise the behavior end to end — the input `QA` formalizes into automated cases in whatever harness the project declares. Distinct from **Edge cases** above, which name *conditions* to cover in the abstract: each scenario here is one runnable instance with a human-readable name, ordered steps, and the real data it runs on. At least one is required to reach Ready.

- **(Human-readable case name — one a non-technical reader understands, e.g. "Manager approves a pending leave request"; never a test-file identifier.)**
  - **Steps:** (user → screen → action → expected on-screen result; one line per step.)
  - **Data:** (the concrete records the run needs, e.g. user `ana@acme.com`, request #4821 in state Pending. This data must already exist in the database — creating it is the author's responsibility, not `QA`'s.)
  - **Expected result:** (what is observably true at the end.)

## Out of scope

- (What this story deliberately does NOT include.)

## Open questions

- (Ambiguity + who owns the answer. Must be empty to reach Ready.)

## Changes

- (The review of the estimate, once the executor adds it: date, who, hours without AI proposed → agreed, why. Later, only if criteria change after In progress: date, what, why.)

## Validation

- (On validation: per-criterion verdict — pass/fail + observed behavior in one line.)
```
