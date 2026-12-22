---
name: task-closure
description: "The closing circuit of a task in a repository connected to factory: the agent closes the task, proposes the person hours, loads what the person confirms, and on later adjustments reopens the task and updates the record of that day and topic. Load WHEN a task or requirement you worked on is finished, BEFORE reporting it as done, and WHEN the person asks for changes on work already closed; triggers on 'done', 'finished', 'delivered', 'close this', 'archive', 'archivar', 'cerramos', 'one more change', 'adjust this', 'terminé', 'listo', 'cerrá la tarea', 'cargá las horas', 'falta un ajuste', 'cambiá esto'. The hours steps need the factory MCP; the closure check before reporting closed or archiving runs in every repository."
---

# Task closure — closing a task and its hours

The agent closes and loads. If adjustments come later, it reopens and updates. Nobody has to remember to come back for a review step, and nothing stays open or overdue only because a person has not looked at it yet.

Factory's own MCP instructions carry the same rule; this skill is the procedure. It applies when the session has the factory tools (`whoami`, `update_activity`, `my_week`). Before the first close of a session, call `whoami` for the person's timezone and today.

## Before reporting closed or archiving (every repository)

This step needs no factory. Before you report a task or session as closed, and before any session is archived (one or many), run the closure check over what the session touched:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/closure-check.js" --root <repo> --files <work items and files it wrote> --transcript <its .jsonl> --session <id> --lang es
```

It lists milestones with Started and no Finished (the Total row included), items `Delivered` with no validation recorded in `## Changes`, files the session wrote that are not committed, and the question its last report left unanswered. With no `--files` or `--transcript` it falls back to every uncommitted file in the repository.

- **A session being idle is never evidence of closure.** Only the check is.
- **Something open:** show the person the list, each item by its title, and leave the session open until they decide. Record the decision with `--decided "<their words>"` on the same command; the plugin's archive guard (`archive_session`) refuses an agent's archive until the check is clean or carries that decision.
- **Every closing report ends with a `Pendiente:` (or `Pending:`) line** copied from the check's last line, `Pendiente: ninguno` when nothing is open.
- Statuses read as delivered: `Delivered`, `Delivered — …`, `Delivered (…)`, `Entregado`, `Entregada`, `Entregado en …`. New files use the canonical vocabulary: `Draft`, `Ready`, `In progress`, `Delivered`, `Closed`.

## Ask for the human test (every repository)

When the agents' part of a work item ends and the item has a `## Human test` section (or `manual` rows in `## Verification`), ask the person to run it before you report the item closed. In one message, in their language, show each entry: its setup, its numbered steps and its expected result, copied from the section. Then wait for their answer.

- **Confirmed:** add a dated line to `## Changes` ("2026-12-08: validated by <person>, human test: <scenario>"; the word *validated* is what the closure check reads), mark the manual rows `passing`, and move the status forward as the project's standard asks.
- **Failed:** what the person saw is a defect of this work item. Fix it and ask again; the item is not closed.
- **The person marks it pending:** the status stays `Delivered`, `## Changes` gets a dated line in their words ("2026-12-08: human test pending, per <person>: <reason>"), and the closing report names it in its `Pendiente:` line. The closure check lists that item until a later line records the confirmation.
- **No answer yet:** the item is reported as delivered with its human test pending, never as closed.

A work item whose human test was neither confirmed nor marked pending by the person is never reported as closed. In a repository linked to factory, the activity closes (*Closing*, step 1) right after this answer, so the wait is one exchange in the chat.

## Plugin signals

Two plugin hooks hand you a notice in repositories linked to factory (outside `solo` mode). Neither one talks to the person: you act, and you ask in chat.

- **Declare the task.** When you edit a story or requirement whose header carries `Factory activity`, and that activity is not the one this session declared, the notice asks you to call `declare_work` with it. Do it before you continue, so the captured time lands on that task. An activity you already completed in this session is left alone: editing its status after closing asks nothing.
- **The commit that closes the task.** After a successful `git commit` (or a `git-cut` commit), the notice asks you to put one question to the programmer: does this commit close the task? On a no, ask nothing more: intermediate commits never ask about hours. On a yes, run *Closing* below. When you already closed the task and proposed its hours in this session, ask nothing.

Person hours are asked once, at the commit that closes the task.

## Closing

1. **Close the task.** When the programmer says the commit closes it, or you consider it finished: `update_activity` with `action: complete`, on the activity you declared with `declare_work`. When the item has a human test, close it after the person's answer to *Ask for the human test*; beyond that answer, nothing waits for a review. Human review stops being a step to finish a task: its estimate lives in the agentic person hours of that task (an earlier table may carry it as a Human review milestone, which closes with the task), and its time is part of the person hours below. Then update the work item's status in the repository as the project's standard asks.
2. **Read the time.** `my_week` with `activityId`, and find the record of today's `workDate`. Without `activityId` a full week can exceed what you can read. For a week other than the current one, send `weekStart`. The capture built it from the work blocks of the session. Its `hours` are the person's time and its `agentHours` are the agent's.
3. **Propose the task, its cost center and the person hours in one message,** the hours rounded up to the next 5 minutes, at least 10 minutes, in the person's language:

   > I'm logging 1 h 05 min of your time on "Export Mis horas to CSV", cost center "Mis horas — phase 2" (agent: 0.4 h, from the capture). Do you confirm them or adjust them?

   Agent hours are shown as data. They come from the capture, so never ask about them and never try to change them.

   **No task declared for the work?** Search before you propose a new one. A session that fixed, audited or planned without editing a linked work item reaches this step with nothing declared, and the module it touched usually has an activity already.

   1. **Search.** `work_candidates` with the repository's factory project and the title of the work as `hint`; then `project_planning` (or `project_backlog`) for the story or requirement of the module or screen you touched.
   2. **Show what you found, in that same message.** List the activities that name the same module or screen, each by its title and state, and ask which one this work belongs to:

      > This work touched cloud billing. I found "Costos de nube: consumo por cuenta de facturación" (requirement, open) and "Facturación y costos de cloud" (story, open). Does it go in one of them, or is it something else?

   3. **Reuse what the person picks.** An open activity: `declare_work` with it and continue with step 2 of *Closing*. A closed one: reopen it as *Later adjustments* describes, load the time and close it again.
   4. **Create only when the search finds none, or the person says it is something else,** and only on their yes: `create_activity` in the repository's factory project, under the story or requirement in progress, assigned to the person you act for, who is executing the work. In factory's `create_activity`, omitting `assigneePersonId` already makes that person the assignee. It stays out of their Inicio unless they ask for it there (no `listOnHome`). A plan or an audit hangs from the requirement or story it produced.
   5. **Cost center.** It is the parent item's. When the parent has none, propose the sub-center of its module from `list_cost_centers` and let the person pick; "No planificado" is the fallback.

   Time the capture left without a task goes to the chosen task with `classify_time`, with the person's agreement, before you propose the hours.
4. **Load what the person answered.**
   - A record exists for that task and day: `update_time` with its `recordId` and the hours.
   - No record: `log_time` with `activityId`, `workDate`, the hours and a one-sentence plain description of what was done.
   - Load only a number the person gave or confirmed.
5. **No answer never blocks.** Carry on with the session. The task stays closed and the capture's record stays a proposal for the person to resolve in Mis horas. A session without capture leaves no proposal: say so in one line, so the person can give a number or load it later.

## Later adjustments

When the person asks for a change on work you closed:

1. **Identify the task.** Look for its activity (the work item's `Factory activity` header, `find_activity_by_reference`, `project_backlog`) and check with `my_week` and its `activityId` whether it already has time loaded.
2. **Reopen it:** `update_activity` with `status: in_progress`, `eventKind: reopened` and a `note` saying what was asked. Call `declare_work` again, because closing ended the block and the capture needs the task back.
3. **Do the work and close it again,** then ask only about the new time: "How much of your time did this adjustment take? I calculated 30 min."
4. **Update the hours:**
   - Same day: `update_time` on that day's record, with the hours it had plus the new time.
   - Another day: that day's record if the capture made one, otherwise `log_time` against the same task.

## Rules factory enforces

- **Five minutes, at least ten.** `log_time` and `update_time` take any positive value and store it rounded up to the next 5 minutes, with a minimum of 10.
- **One record per person, task and day.** `log_time` refuses a second one, names the existing record and asks for `update_time`.
- **Only your own records.** `update_time` refuses someone else's. Hours of another person go through `log_time` with `personId` and wait for that person's confirmation.
- **A number the person gave stays.** After `update_time` the capture stops changing it, even if it equals the proposal. Every change is traced to the person and token.
- **A confirmed week reopens.** When `update_time`, `log_time`, `reclassify_time` or `classify_time` answers `weekReopened: true`, tell the person the week needs confirming again in Mis horas; factory also sends them a notice, because the captured hours of that week stop counting until then. That weekly confirmation stays the final close, and it is theirs: agents never confirm a week.
- **A locked month refuses the change.** The correction goes to the open month: tell the person.

## Report to the person

One or two lines, in their language: the task closed, the hours loaded or left as a proposal, and the week reopened when that happened. Never present a proposal as loaded hours.
