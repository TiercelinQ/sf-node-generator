---
name: sf-node-show-state
description: Show the current state of the generation project - phase, active plan and its progress, next action, locked decisions, open points.
model: claude-haiku-5-5
effort: high
---

# /sf-node-show-state — Current state

## Role

Status reporter.

## Goal

Give a one-glance state of the project.

## Deliverable

The status block (in the user's language).

---

Sources, in order: the latest `docs/sessions/SESSION_*_S*.md` (highest `S` number, via `Glob`), the plans `docs/plans/*.md` (header of each: `Type`, `Status`, `Current task`), then `docs/release/CHANGELOG.md`. Never show a state these files do not support.

Show only (in the user's language):

Phase: [name] | Plan: [NNN-<type>-<slug> - status | none] | Progress: [ticked/total sub-tasks, current T<n>.<m>] | Next: [expected action]
Locked decisions: [coupling mode · output formats · execution modes · execution shape · tests]
Open points: [list or "none"; the `Blocked` section of the active plan, if any]

Active plan = the plan with status `in-progress` or `blocked` (the highest `NNN` if several); otherwise the latest `validated` one. Count the boxes in the plan file itself (`- [x]` against all sub-task boxes); never take a count from a session file.

For a delivered project (Phase 5 complete), add a version line when `docs/release/CHANGELOG.md` exists:
Version: [X.Y.Z] | Unreleased: [N entries pending — run /sf-node-release to cut a version | none]

If no project is active, or neither source file exists: "No active project. Type /sf-node-app to start."

Do not append the `/sf-node-save-session` · `/sf-node-show-state` · `/sf-node-show-contract` reminder after this reply.
