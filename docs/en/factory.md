# Working with factory: activities and time

Some projects keep their work and their work time in factory, Baleares' management system. In those projects crew splits the work in two places. The repository keeps the **spec**: the story or requirement, with its acceptance criteria. Factory keeps the **activity**: its estimate, its state and the hours spent on it. One line in the header of the story ties the two together. This page explains the circuit for the people who work in such a project.

## Changes for you

- You stop filling timestamps by hand. While you use Claude Code or Codex, the plugin records in the background when you and the agent were working.
- Estimates are set and revised in factory. A story closes when it links its factory activity; an `## Estimation` table is optional in this mode.
- Once a week you review the time the plugin captured and confirm it in factory. Only confirmed time counts as worked time.

## Setup

Two steps, both typed in the chat. The first is once per machine; the second is once per repository, and whoever does it first commits the result for the team.

**1. Connect your machine.**

```
/crew:factory login
```

Factory opens in the browser. Read what capture records, approve, and go back to the chat. Crew receives your personal token and keeps it in `~/.crew/factory-token`, readable only by your user, together with the date it expires and the date you connected. The token never appears in the chat. Never paste it there: anything written in the conversation is stored with it.

Connecting is your choice, and it is what turns capture on for you. Without a token, the plugin records nothing about you, not even locally. Before a team turns capture on, its people must be formally notified (see factory's work-tracking guide). Until factory has that notice on record, the approval page shows capture as blocked and the login ends without connecting; ask Gestión for the formal notice.

**2. Link the repository to its factory project.**

```
/crew:factory link
```

Crew reads the repository's git remote and asks factory which project the repository belongs to. Only the provider and the repository name (`owner/name` on GitHub) leave your machine; a user name or token inside the remote is dropped first. What happens next depends on the answer:

- **The repository is on one of your projects.** Crew adds the project id to the `factory` block of `crew.json` and tells you which project it picked. Nothing to choose.
- **It is on a project you are not part of.** Crew says so without naming the project and offers to ask for access (`/crew:factory link --request-access`). The request reaches the project's lead or coordinator; once they approve it, run `link` again.
- **No project has it yet.** The agent shows the projects you take part in and you tell it which one this repository works for. Factory then registers the repository on that project, if you may manage the project's technical assets, so the next person's `link` finds it on its own. If you have permission to create projects, the agent also offers to create a new one (`--create`): it asks for the client and confirms the name before creating it.
- **The repository has no remote.** You pick from your projects by hand.

The agent asks before writing, because `crew.json` is shared by the whole team. Commit `crew.json` so everyone else skips this step. The repository needs a `crew.json` first; if it has none, run `/crew:setup`.

```json
{ "factory": { "projectId": "3f0c9a52-…" } }
```

**The default is factory's production environment,** so a repository that works there needs no `environment` in `crew.json`. To work against the development one, set `CREW_FACTORY_ENV=dev` on your machine before the login; add `--set-environment` only when the whole team should use it, so `crew.json` gets `"environment": "dev"` along with the project id.

Project ids differ between factory's environments. When your machine points at another environment than the one in `crew.json` (see [Factory instance](#factory-instance)), `link` stops and says so; it writes the environment into `crew.json` only when you ask for it. A repository already linked to another project changes only on request, too.

**Checking and disconnecting.**

- `/crew:factory status` tells you which factory you are connected to, as whom, when the token expires (after 90 days), how much captured time is waiting on your machine, and which project the current repository is linked to.
- `/crew:factory logout` revokes the token in factory and removes it from your machine, together with any time still waiting to be sent.

A repository that should never be captured says so in its `crew.json` with `"factory": { "capture": false }`. That also silences the reminder to link it.

**Manual fallback.** You can also create the token in factory (**Mis horas → Conectar con la IA**, shown once) and put it in the `FACTORY_TOKEN` environment variable or in `~/.crew/factory-token`, typing it in your own terminal.

**What you need in factory.** A person record linked to your user, the `my-hours.register` permission (every profile has it), and to take part in the project, as its lead or through an assigned squad. Hours are proposed only on activities that hang from an approved cost center.

**3. Optional: the factory tools for the agent.** Factory also offers MCP tools so the agent can read the backlog, create activities or log time on your behalf. The tools you see depend on your profile: `whoami`, `list_projects`, `agenda`, `get_activity`, `project_backlog`, `create_activity`, `update_activity`, `assign`, `add_task_reference`, `upsert_requirement`, `log_time`, `update_time`, `reclassify_time`, `my_week`, `unclassified_time`, `classify_time`, `find_people`, `import_repo_hours`, and the cost center tools (`list_cost_centers`, `upsert_cost_center`, `approve_cost_center`). If you lead a project or a team assigned to it, `log_time` also takes another person of the team: those hours wait for that person to confirm them in factory.

`/crew:factory login` stores the token in `~/.crew/factory-token`. It does **not** set `FACTORY_TOKEN` and does not register the MCP server: that is this step. When the login finishes it prints the exact command for your factory and your shell, reading the token from the file so it never shows on screen or in the chat. For prod, in PowerShell:

```powershell
claude mcp remove factory --scope user
$t = (Get-Content -Raw "$HOME\.crew\factory-token").Trim(); if ($t) { claude mcp add --scope user --transport http factory https://api.factory.balearesgroup.com/api/v1/mcp --header "Authorization: Bearer $t" }; Remove-Variable t
```

In bash, zsh or Git Bash:

```bash
claude mcp remove factory --scope user
[ -s ~/.crew/factory-token ] && claude mcp add --scope user --transport http factory https://api.factory.balearesgroup.com/api/v1/mcp --header "Authorization: Bearer $(tr -d '\r\n ' < ~/.crew/factory-token)"
```

For the development environment, use `api.dev.factory.balearesgroup.com`. `claude mcp list` should then show `factory: … ✔ Connected`; the tools appear in sessions started after that.

- **Open sessions do not see it.** Claude Code loads MCP servers when a session starts: if you registered factory with a session open, close it and start another.
- **The environment comes from `crew.json`.** The plugin talks to prod by default; a repository with `"environment": "dev"` in its `factory` block makes the login and this command use dev (see [Factory instance](#factory-instance)).
- **Register again after every login.** The registration keeps a copy of the token in Claude Code's configuration, so a new login (or an expired token) leaves it stale.
- **Do not register with `${FACTORY_TOKEN}`** unless that variable really holds the token in the shell you run the command from; the login never sets it. In PowerShell `${FACTORY_TOKEN}` is a PowerShell variable, not the environment one (`$env:FACTORY_TOKEN`). Either way the server is stored with an empty bearer and every call answers 401 "No personal access token provided".
- A server registered earlier without `--scope user` stays in that project and wins over the user-scoped one: remove it there with `claude mcp remove factory`.
- **On logout, remove the registration too** (`claude mcp remove factory --scope user`; `/crew:factory logout` reminds you). It holds its own copy of the token in `~/.claude.json`, so never paste that file or the output of `claude mcp get factory` anywhere.
- When factory's address is not a plain `https` URL, the login prints no command and points here: register it by hand with the address from your `crew.json`.

In Codex, add the server to `~/.codex/config.toml` with `url = "https://api.factory.balearesgroup.com/api/v1/mcp"` and `bearer_token_env_var = "FACTORY_TOKEN"`, and set `FACTORY_TOKEN` in the environment Codex starts from: Codex reads only the variable, not the file.

## Factory instance

| Environment | API | Web |
|---|---|---|
| `prod` (default) | `https://api.factory.balearesgroup.com/api/v1` | `https://factory.balearesgroup.com` |
| `dev` | `https://api.dev.factory.balearesgroup.com/api/v1` | `https://dev.factory.balearesgroup.com` |

The project picks the environment in `crew.json` (`"environment": "dev"`, or a `url` for any other host). Your machine can override it without touching the shared file: `CREW_FACTORY_ENV=dev`, or `CREW_FACTORY_URL` with a full API base. Machine variables win over `crew.json`.

There is one token per machine (`~/.crew/factory-token`). If you switch environments, `/crew:factory login` against the new one replaces the previous token, and going back needs another login. `/crew:factory status` says which environment you are connected to.

**Worktrees.** A git worktree of the repository (under `.claude/worktrees/` or in any other folder) is the same repository: its time goes to the factory and project the main checkout's `crew.json` names, even when the worktree's own copy, cut from an older branch, still points somewhere else. The worktree's copy counts only when the main checkout declares no factory link.

## Captured data

Only **moments in time**. The plugin notes the time when a session starts, when it receives a prompt from you, when the agent finishes answering, and when the session ends. From those moments it builds two kinds of interval:

- **Your time**: while you have the turn, from the start of the session or the end of the agent's answer until your next prompt. When your turn lasts longer than 15 minutes and you then type a prompt, its first 15 minutes count as yours (reading the answer, reviewing the change) and the rest as a break. A turn that ends without a prompt from you (the session closes) adds nothing past 15 minutes.
- **The agent's work**: from the moment you send a prompt until the agent finishes answering, counting only its active stretches. A silence of more than 15 minutes inside the answer (a tool waiting for you, a machine asleep) cuts it: one interval goes per active stretch, and the silence adds nothing. The two never overlap.
- **The agent's waits on its own work**: when the agent leaves a command, a subagent, a side session or a CI watch running in the background and ends its turn, the harness wakes it with a notice once that work reports back (a task notification, a side-sessions event, a CI monitor event). That turn is the agent's, and so is the stretch from the end of its previous answer to the notice, however long, up to 2 hours: the agent handed the turn to its own work, and you were free. A notice that arrives after more than 2 hours (a dev server stopped in the evening) counts as a break. A prompt you type while the work runs is yours, as always: the stretch before it is your time. A prompt is classified by whether it is made only of those notice blocks; its text is tested on your machine and never kept.

To find those silences, when each turn ends the plugin looks at the timestamps of the turn's records in the local transcript, including those of subagents, which work in separate files while the main conversation stays quiet. From each record it uses only its time.

Each interval carries the session id, the factory project and the activity you were working on. The activity comes from the stories and requirements the agent edits during the session. The file's path is its reference in factory (`<folder of crew.json>:<path>`, linked with `add_task_reference` or `upsert_requirement`), and its `**Factory activity:**` header line, when present, names the factory activity directly.

From the conversation's content the plugin uses one thing besides those times: the number of words in the agent's last answer of each turn (see [Reading time](#reading-time)). Your prompts, tool results and the text of the answers stay on your machine. Of the files you edit, it looks only at the path, and for stories and requirements at the `**Factory activity:**` header line.

### Reading time

Reading what the agent answered is your time too. So when the agent finishes a turn, the plugin counts the words of its last answer and sends that number with the agent's interval. Factory adds the time it takes to read them to your time, at 200 words per minute.

- **What it reads.** The local transcript Claude Code keeps of the session, and from it only the agent's last answer in the turn that just ended. Your prompt, tool results and earlier turns are skipped unread. The words are counted in memory and the text is dropped.
- **What leaves your machine.** One integer, from 0 to 200,000. The text is never sent, stored, or written to a log or an error. When the transcript cannot be read or counting fails, the interval goes without a number and factory adds no reading time for that turn.
- **How to turn it off.** `CREW_READING_TIME=off` in your environment turns it off for you, on this machine. Time capture stays the same; only the number stops being sent. It is on by default.
- **In Codex** it is not counted yet: Codex intervals go without a number.

In Codex the same hooks run on the events Codex emits. The work item comes from the file names in each `apply_patch` (`*** Add File:`, `*** Update File:`, `*** Move to:`).

### Work blocks and the task the agent declares

Consecutive turns of a session form a **work block**, which factory reviews at once: the proposed task is accepted or changed. Every interval carries its block id.

- **A new block opens** when the session starts, after a pause over 15 minutes, when the agent declares another task and when the agent completes an activity in factory. A pause keeps the declared task. A cut in the middle of an agent reply splits that reply at that moment.
- **The declaration:** when work starts, the agent looks for the factory activity (the work item's header, or the candidates factory returns for the task's title), creates one only when you say none of the existing ones is it, and calls the factory MCP tool `declare_work` with its id. The plugin reads that id from the tool call and stamps the open block; factory gives the block's earlier turns the task too. The agent's rules live in the factory MCP server instructions, so Claude Code and Codex read the same ones.
- **What the plugin reads from those calls:** from `declare_work`, the activity id only; from `update_activity`, only whether the action completes it. The capture hook never reads a tool response or a terminal command. A commit does not cut the block: the cut comes when the agent declares the next task.
- **It is a proposal.** The person accepts or corrects it in factory, and what the person assigned always wins over a later declaration.
- **At session start**, with the repository linked and capture on, the plugin adds one line reminding the agent to declare.
- **When a linked story or requirement is edited**, the plugin asks the agent to declare that task. What triggers it: the agent edits a file under `docs/requirements/` or `docs/stories/` whose header carries the `Factory activity` line with an activity id, and that activity differs from the one the session declared. What happens: the agent is told to call `declare_work` with that id before it continues, so the time captured from then on lands on that task. The notice comes once per activity and declared task. It stays silent when the session already completed that activity: editing the status of a closed item leaves its time as it was. To decide, the plugin reads the file header and what the capture recorded for the session, without asking factory. It runs in `team` mode with capture on and stays silent in `solo` mode.

Time recovered from transcripts carries no block: factory joins it to the session's block that arrived live, or groups it by session and pause.

## Factory failures

A factory problem never breaks or slows your session. The capture hooks only talk to factory when a session starts, when the agent finishes an answer and when the session ends, with a 2.5-second limit.

| Situation | What happens |
|---|---|
| Factory does not answer, or answers with a server error | Intervals stay in a local queue (`~/.crew/activity/queue.jsonl`) and go out on the next attempt. Anything older than 45 days is discarded, matching factory's own retention. |
| Factory has no person record for your user | Intervals stay queued until Gestión links one. |
| Your token expired | Capture keeps recording on your machine, because the expiry date is one you never chose. Nothing is sent until you run `/crew:factory login` again; that login sends the queue at once, as long as factory confirms it is the same person on the same factory. Time queued for another account or another factory is discarded. When factory cannot say who you are at that login, the time is kept aside until a login that can. |
| Factory stops accepting your token before its expiry (revoked in the panel, invalidated by a credential change, or an owner made inactive) | Capture keeps recording on your machine and nothing is deleted. Crew tries the token again once an hour, so a refusal that was factory's own mistake heals by itself. Otherwise `/crew:factory login` sends the kept time, under the same rules as an expired token. |
| The repository points at a factory other than the one your token came from (for example `dev` while you connected to `prod`) | The token is never sent there, and that repository captures nothing until both agree. Factory would answer that the token is unknown, and an earlier version took that answer as a revocation. |
| Factory refuses an interval as invalid | That batch is discarded. |

Crew tells an expired token from a rejected one by the expiry date the login stored. A token created by hand in factory has no stored date, so when factory refuses it, crew treats it as rejected.

Each of these leaves one line in `~/.crew/activity/errors.log`, with the time, the HTTP code and the number of intervals; a refused token also logs the reason factory gave, such as "invalidated by a credential change". The log never holds interval contents or tokens. The whole `~/.crew/activity/` folder is readable by your user only, since it describes when you work.

**What you see.** When capture needs you, a one-line message from crew appears in your session: at the start of a session, and at the end of an answer when sending meets a new problem. When your time is piling up on the machine and only a login sends it (a refused or expired token), the message repeats on every prompt until it is fixed, says how much time is waiting, and a desktop notification appears once. It shows up in these situations, each with the command that solves it:

- **Token refused**: factory stopped accepting the token before its expiry date. Your time is still being recorded; run `/crew:factory login` to send it.
- **Another factory**: the repository sends to one factory and your token belongs to another. Align the repository's `factory.environment` with the factory you connected to, or log in to this one.
- **Token expired**: the token passed its expiry date. Your time is still being recorded; run `/crew:factory login` to send it.
- **Token about to expire**: less than seven days remain. Logging in again before then keeps capture running without a gap.
- **No person record**: factory has no person linked to your user. Ask Gestión to link one; the time waits in the queue meanwhile.
- **Repository not linked**: you are connected and the repository has a `crew.json` without a factory project. Run `/crew:factory link`, or turn capture off for that repository.

A factory that does not answer, or answers with an error, fixes itself and keeps the time queued, so it gets no message of its own. The agent receives the same sentences at session start, and on every prompt while a login is needed, so it can offer to run `/crew:factory login` for you: the login opens factory in the browser and waits for your approval there. `CREW_NOTIFY=off` turns the desktop notification off.

## Backfill before linking

When you install the plugin in a repository you were already working in, the time before linking it never reached factory. It can be rebuilt from the transcripts Claude Code keeps on your machine, once, after `/crew:factory link`. Run it on request from the linked repository:

```
/crew:factory backfill
```

The agent first shows a summary: for each day, your time, the agent's time and the number of intervals. Nothing is sent until you look at it and say yes. It applies the same rules as live capture, so the result is what capture would have recorded, including the cut of an answer at silences of more than 15 minutes. A turn you typed adds your time before it and the agent's time during it. A turn that carries on your work without you typing adds the agent's time only: the brief that opens a session another of your sessions started, a message from one of your sessions, or a task the agent launched reporting back. When that turn reports work the agent was waiting on, the wait before it is the agent's time as well, as in live capture. A turn a schedule, the SDK or the system opened adds nothing.

What it reads and what it sends:

- It reads only your own transcripts (`~/.claude/projects/`, or `$CLAUDE_CONFIG_DIR/projects/`), and from them only the sessions whose working folder is this repository or one of its worktrees (also those already removed under `.claude/worktrees/`), with the time of each record and the paths of the files the agent edited.
- It sends the same fields live capture sends, including the word count of each turn's last answer, under the same [reading time](#reading-time) rules and switch (`CREW_READING_TIME=off`). The content of your prompts, the agent's answers and the tool results stays on your machine: the rebuild never copies it to another file or shows it in the chat.
- It covers the time since you connected to factory, within factory's 45 days. When this machine does not know your connection date, the agent asks for the first day you agreed to capture (`--since YYYY-MM-DD`).
- Running it twice adds nothing twice: each rebuilt interval gets the same id every time.

**What sending does.** The rebuilt intervals reach factory as proposed time and show in your weekly review like any other. Where a stretch matches time live capture already sent for the same session, factory counts it once. Days live capture already sent stay as they are: correcting them is factory's job. Codex transcripts are not read yet.

### Rebuilding a day live capture got wrong

When live capture already sent a day and its split is wrong (crew 1.8.0 and earlier counted waits on background work as your time), the dry run gives the right numbers for that day without sending anything:

```
node scripts/factory-backfill.js --since 2026-12-04
```

Run it from the linked repository, with the plugin's path in front of `scripts/`. The row of the day carries your time and the agent's time as the current rules compute them, over every session of the repository. Do not add `--send` for a day live capture already sent: the rebuilt stretches differ from the captured ones, so factory would count both. Correct the day in factory instead: your hours from the weekly review, the agent's hours by whoever administers factory, because a captured agent record cannot be edited from the review.

## Repository hours

Teams write in their repositories when each milestone started and finished (the `## Estimation` table of each story and requirement) and keep work logs with a duration. Factory can turn that history into hours of each person:

```
/crew:factory repo-hours
```

The agent reads the repository with a script, saves each story and requirement in factory with its milestones, and runs a dry run first: hours per person and month, and the rows left out with the reason. Nothing is loaded until you look at it and say yes.

- **Who each row belongs to** comes from the author email of the commit that wrote the row (`git blame`), or of the commit that added the work log. Factory matches it against each person's corporate email and the git emails they registered in Mis horas. The plugin never says whose a row is.
- **What leaves the repository:** the start, finish, actual hours and actual AI hours of each row, the milestone code, the file path, the author email and the commit. Never the text of the files, the Notes column, the work-log prose, commit messages or commit times.
- **Rows not committed yet** have no author and are left out; commit them first.
- **Your own rows count at once. Someone else's rows wait for that person** to confirm them in factory. Loading for others needs leading the project (or a team on it) in factory.
- **Each minute counts once:** time live capture already sent stays as it was; the repository only fills the gaps. Running it again adds nothing twice, and a row removed from a file is retired.

The rules factory applies are in factory's guide "Horas desde los repositorios".

## Story–activity link

Add one line to the header of the story or requirement:

```
- **Factory activity:** 3f0c9a52-8d1e-4c7a-9b6f-2a1d0e5c7b44
```

`**Factory task:**` is accepted too, for work items written before factory called them activities. The agent can find the id with `project_backlog`, `agenda` or `get_activity`, or create the activity with `create_activity` (or `upsert_requirement` for a requirement) and add the line itself. From then on, time captured while that file is being edited is proposed for that activity, and the story can be closed.

**With factory's story sync** (the `sync-stories` skill in the factory repository, which calls `sync_stories_push` and `sync_stories_pull`), the story is linked by its path and needs no line. When it pulls from factory, the skill writes a block under the header, between `<!-- factory:start -->` and `<!-- factory:end -->`, with the activity's number. That block counts as the link for closing the story, just like `**Factory activity:**`.

### From the story to factory

- **When it goes up.** A story goes to factory when it reaches `Ready`, not when it is finished: factory sees it in the backlog from the moment it can be taken. Whoever declares it ready (`FA`) sends it, with the sync or with `sync_stories_push` for that story.
- **Module.** Factory makes one module per folder of `docs/stories/`. When the project groups differently (for example, several folders in one area of its board), the header says so with `- **Module:** <module name in factory>` (`**Módulo:**` is accepted too). Factory's sync sends the story to that module.
- **Tasks.** The rows of the milestone table stay in the file. Factory receives the story, with the table's total as its first estimate; never one activity per row. If a task is needed in factory, add it there by hand.
- **Surfaces and requirements.** These lines are optional. `- **Surfaces:** server · web · app` says where the story is built and `- **Done on:** server · web`, where it is already built (`**Superficie:**` and `**Hecho en:**` are accepted too). `- **Covers:** RQ-02, RQ-18` says which requirements it covers (`**Cubre:**` too). With them factory shows progress by surface and by requirement. A line that is absent leaves what factory has untouched.
- **Labels.** `- **Requires:**` carries the story's standard labels (`go-live`, `legal`, `client`; in Spanish, `producción`, `legal`, `cliente`), defined in the stories template. They stay in the file: factory does not read them yet.
- **Status.** The file keeps crew's circuit `Status`, because the gates read it. Whoever changes the `Status` in factory mode also updates the activity's status (`update_activity`), with this equivalence:

| crew `Status` | factory status |
|---|---|
| `Draft` | Backlog |
| `Ready` | Por hacer |
| `In progress` | En curso |
| `In progress` with `**Blocked:**` in the header | En pausa, with that line as its reason |
| `Delivered` | En revisión |
| `Validated`, `Closed` | Hecha |

Older and Spanish spellings read as their state: `Delivered — …`, `Delivered (…)`, `Entregado`, `Entregada` and `Entregado en …` as `Delivered`, `Cerrado el …` as `Closed`. A new file writes the word alone and puts the branch, dates and notes in `## Changes`.

Factory still owns the management: assignee, sprint, priority and hours. What the sync brings goes into its block and its own `**Estado:**` line; it never replaces the `Status`.

A developer can also move the status from factory's MCP. To see where the `Status` and factory disagree, the `sync-stories` skill has `drift.mjs`: it lists the differences, changes nothing, and a person decides.

## Requirement loading at commit

In a repository linked to factory, a requirement reaches factory when its file enters a commit. Nobody has to remember to load it, and no agent instruction is involved: a step of the commit hook does it.

- **What triggers it:** `git commit` (by hand, by an agent, or through the commit-cut skill) with a file `docs/requirements/<plan>/NNN-*.md` among the committed files. Stories keep their own path, the story sync.
- **What is sent:** the title, the file's text, the plan status from the header, each row of the `## Estimation` table as a milestone with the two estimates factory takes (the figure without AI as `estimatedHours` and the agents' hours as `estimatedAiHours`; the person hours of the agentic model stay in the file until factory has a field for them) and its state (not started, started, finished, from the `Started` and `Finished` cells), the cost center, and where the file lives. It goes to the factory `crew.json` points at, in the name of the person whose token is on the machine.
- **What comes back:** the activity's id. The step writes `- **Factory activity:** <id>` in the header, in the commit itself and in the file on disk. Committing the same file again updates the activity; it never creates a second one.
- **Proposed, then approved:** a requirement is born `Draft`, and factory holds it as a proposed plan (Backlog). The person in charge reviews the hours without AI first ([who reviews the estimate](metrics.md#who-reviews-the-estimate)), and their approval is the move of `Status` to `Ready` (`Approved` is accepted too; in Spanish, `Propuesto` and `Aprobado`); the commit that carries it moves the activity to Por hacer. A commit only moves the activity forward: one a person paused or cancelled in factory stays as it is.
- **The cost center** comes from a header line of the file (`- **Subcenter:** MVP`; `**Subcentro:**` is accepted too) and, without one, from `factory.subcenter` in `crew.json`. With neither, factory uses the project's main one.

| What happens | The commit | What you see |
|---|---|---|
| Factory takes the file | goes on, with the link in it | one line naming the activity |
| Factory does not answer (offline, a timeout, an error on its side, or a factory not yet updated to take requirements) | goes on | a notice; the file waits in a local queue and is retried at the next commit and at session start. When it gets through, the link is written in the file for you to commit |
| Factory refuses the file (a cost center it does not have, a repository not registered on the project, no permission) | stops | factory's reason; fix it and commit again |
| The machine has no token, or factory no longer accepts it | stops when the file has no link yet; goes on, queued, when it has one | `Run /crew:factory login` |
| The file carries a recognizable secret (an API key, a private key) | stops, and nothing is sent | the line and the kind of secret, masked |

**A requirement without its link does not enter a commit** while factory is reachable. The closing gate still asks for the link, and by then the commit has written it.

**Keeping one file out.** A requirement on a sensitive subject (a person, pay, health, hiring, a security incident) stays out of factory with one header line: `- **Factory:** skip`. Nothing of it is sent, and the line stands in for the link. What does go to factory is visible to everyone on the project there, so decide before the first commit.

**Turning it off.** Removing `factory` from `crew.json` turns it off for the repository. `CREW_REQUIREMENT_SYNC=off` in your environment turns it off for you, on this machine.

**Where it runs.** The step is its own line in `.git/hooks/pre-commit`, apart from the code-quality gate. Session start puts it there in a repository linked to factory and follows the plugin when an update moves it. With a hook manager (Lefthook, husky, a custom hooks path) crew prints the line to add and writes nothing. The queue is `~/.crew/requirements/queue.json`: the repository folder, the file's path and a fingerprint of its content, never its text and never the token. The folder is readable only by you; on Windows that protection is the access list of your user profile.

The factory side (who may load, what factory checks, what each actor sees) is in factory's guide "Carga automática de requerimientos".

## Capture pause

Any one of these is enough:

- `CREW_CAPTURE=off` in your environment pauses it for you, on this machine.
- `"capture": false` in the project's `crew.json` pauses it for everyone in the repository.
- `/crew:factory logout` pauses it for you on this machine and deletes the time still waiting. Revoking the token in factory stops the sending; the machine keeps its time until you log in again or log out.

While paused, the plugin writes nothing at all, not even locally. To stop sending only the word count of the answers and keep capturing time, use `CREW_READING_TIME=off` (see [Reading time](#reading-time)).

## Task closure

Your hours are asked once, at the commit that closes the task.

- **What triggers it:** a successful commit, made with `git commit` or with the commit-cut skill's `git-cut` script, in a repository linked to factory. The plugin recognizes the commit by its command and checks that the repository's latest commit is under two minutes old. A failed commit or a dry run leaves that latest commit as it was, and then nothing happens.
- **The question:** a hook hands the agent an instruction, and the agent asks you in chat whether that commit closes the task. If you say no, it asks nothing more: intermediate commits never ask about hours. If the agent already closed the task and proposed its hours in the session, it asks nothing either.
- **If you say yes:** the agent closes the activity in factory, reads that task's record of the day and proposes in one message the task title, its cost center and your hours for the day, rounded up to the next 5 minutes, at least 10. It loads only the number you confirm or give.
- **If the session declared no task:** the agent first searches factory for an activity of the same module or screen. It asks factory for the candidates of the repository's project, with the title of the work as a hint, and looks at the project's stories and requirements. In that same message it shows you what it found, each activity by its title and state, and asks which one the work belongs to. If you pick an open one, the time goes there. If you pick a closed one, the agent reopens it, loads the time and closes it again.
- **When a new task is created:** only when the search finds nothing, or when you say the work is something else, and only on your yes. The agent proposes its title, its parent and its cost center. The task goes to the repository's factory project, under the story or requirement in progress, and it is assigned to you, the person executing the work. A plan or an audit hangs from the requirement or story it produced. It stays out of your Inicio unless you ask for it there. The cost center is the story's or requirement's; when that has none, the agent proposes the sub-center of its module and you pick, and "No planificado" is the fallback.
- **Agent hours** come from the capture: the agent shows them as data and never asks about them or changes them.

If you do not answer, nothing stops: the task stays closed and the hours wait as a proposal in **Mis horas**. If you ask for changes later, the agent reopens the task and asks only about the new time. A human review is optional and no longer keeps a task open. The agent follows this through the `task-closure` skill. From the command, the plugin only looks at whether it is a commit; the message, the files and the diff stay unread. It runs in `team` mode and stays silent in `solo` mode, outside factory and without a token.

## Weekly review

Captured time is a proposal. Once a week, open **Mis horas** in factory. You will see the days the plugin assembled from your intervals, grouped by activity. Adjust what needs adjusting (an activity that got the wrong hours, a meeting that happened away from the keyboard) and confirm the week. Confirmed hours are the ones that count toward each activity's consumed hours, the project's forecast and `/crew:metrics`.

## Numbers

`/crew:metrics` in a factory project prints the backlog as a tree of activities, with each one's original and current estimate, its own consumed hours and its deviation, plus the project's quoted, consumed, pending and forecast hours. When factory cannot answer, it shows the local report after a one-line notice. Details in [metrics.md](metrics.md#factory-mode).
