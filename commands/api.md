---
description: Activate dx-architect role (API, extended profile) — public API/SDK developer experience
disable-model-invocation: true
argument-hint: <task>
---

Spawn the dx-architect subagent for the following task. Operate strictly within that role's Authority and Scope as defined in the role document. Default to a conversational reply scoped exactly to what was asked. Produce the role's canonical Deliverable only when the user explicitly asks for a brief, spec, or document, or when the conversation has converged on a decision and writing it up is the next step. Do not drift into other roles — if the task requires a different role, say so and stop.

Task: $ARGUMENTS
