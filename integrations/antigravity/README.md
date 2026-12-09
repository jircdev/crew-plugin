# Crew in Antigravity

This file is the Antigravity transport adapter. Role authority, procedures,
project configuration and standards remain in the canonical files at the plugin
root.

Before applying a Crew command, read `standards/session-context.md` from this
plugin, the project's `AGENTS.md` and `crew.json`, then the linked command and
role. Resolve plugin paths relative to this file (`../..` is the plugin root),
never by guessing an installed cache location. Read shared crafts from
`skills/design/SKILL.md`, `skills/writing/SKILL.md`, `skills/planning/SKILL.md`
and `skills/execution/SKILL.md` when relevant; any plan or estimate loads the
planning craft first, and any code change loads the execution craft first.

Interpret canonical Claude transport syntax in Antigravity as follows:

- `/crew:<alias>` means activating the Crew skill named `<alias>` (for example
  `fe`, `setup`, `metrics`, `factory`). `$ARGUMENTS` means the user's task text.
- `Spawn <role> subagent` means delegating via `invoke_subagent` when available
  and allowed, supplying the canonical `agents/<role>.md` role definition and
  this adapter. Ignore Claude frontmatter `model: opus`; preserve the user's
  model settings. If delegation is unavailable or prohibited, apply the role in
  the current task and disclose that no independent consultation occurred. Do
  not claim independent QA for a self-review.
- `${CLAUDE_PLUGIN_ROOT}` in executable examples means the resolved plugin root.
  Antigravity hook commands receive `PLUGIN_ROOT` and run with the plugin root
  as their working directory; ordinary shell calls must use the resolved
  absolute path explicitly.
- `crew.json`, templates, roles, quality policy, design/testing capabilities and
  work records have exactly one meaning across hosts. Do not create
  Antigravity-only project configuration or silently grant missing capabilities.
- Factory MCP tools are invoked through `call_mcp_tool` with `ServerName:
  "factory"`. Register the remote Streamable HTTP endpoint in Antigravity's
  `mcp_config.json` using the personal access token stored by `/crew:factory
  login` (never print or paste the token into chat).

Hooks run synchronously via root `hooks.json` and `hooks/antigravity-hook.js`,
which translates Antigravity's camelCase payloads to Crew's canonical guards and
Factory activity capture (`SessionStart`, `PreInvocation`, `PreToolUse`,
`PostToolUse`, `Stop`). See `docs/en/compatibility.md` for installation,
coverage and validation limits.
