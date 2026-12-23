# Crew in Antigravity

Antigravity runs Google's models. Crew reaches it as a generated plugin with the same crafts, roles, baseline and time capture as in Claude Code.

## Install

Build the package in a new folder, check it and install it:

```
node scripts/package-antigravity.js <new-folder>
agy plugin validate <new-folder>
agy plugin install <new-folder>
```

Repeat the three steps to update.

## What works there

- **Plans, estimates, code changes, design and closure**: the five crafts load as skills, and the baseline is an always-on rule.
- **Roles**: they are available as Antigravity subagents. Each one carries the shared rules inside, because Antigravity adds nothing to a subagent when it starts.
- **AI time and person time**, in a repository linked to factory with this machine signed in (`/crew:factory login` from Claude, or `node scripts/factory-login.js`). AI time runs from the first model call of a turn to its end; person time runs between the end of a turn and the next one, up to 15 minutes. Declaring an activity through factory's tools moves the time to it.

## What is different from Claude Code

- The guards that block an edit or a command (estimation table, timestamps, production, archive) do not run. Their rules reach the agent as instructions.
- The time spent reading the answer is not added, and a silence inside a turn is counted, because Antigravity's transcript format is undocumented.
- There are no `/crew:<alias>` commands: ask for the role by name.
