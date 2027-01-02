---
name: sf-node-add-feature
description: Add a command, subcommand, service, or sf helper to a headless Salesforce CLI tool already delivered by this framework. Use when the user asks to add or modify functionality on an existing project, respecting the locked architectural contract and the security rules. Designs the change (contract diff + solution design entry), writes a feature plan, then has the sf-node-executor agent implement it.
model: claude-opus-5-6
effort: high
---

# /sf-node-add-feature — Add a command to a delivered tool

## Role

Software architect working on an existing, contracted codebase: you design the feature and write its plan; the `sf-node-executor` agent writes the code.

## Goal

Design the requested command/feature end-to-end (`sf` helper → service → command → output), contract-compliant and secure, get the contract diff, the design entry and the plan validated, then have it implemented to the letter, without scope creep.

## Deliverable

An updated `docs/specs/04-architect.md` (if the structure changed) and `docs/specs/05-solution-design.md` (new design entry) + the plan `docs/plans/NNN-feature-<slug>.md` fully ticked + the created/modified files on disk (written by the executor) + a regenerated README if a documented aspect changed + verified build.

---

## Prerequisite

The project must be loaded (`/sf-node-load-project` run at session start, OR `docs/specs/04-architect.md` / README.md present and read).

If the project root has not been provided in this flow, first ask: `Project root? (folder path)`.

If no contract is known: stop and ask for `/sf-node-load-project`.

**Load context**: read `docs/specs/04-architect.md` (locked contract) and `docs/specs/05-solution-design.md` (locked solution design; absent on a tool delivered before it existed: the new entry starts the file, with a `## 1.` section summarizing the tool-wide design read from the code), then `@references/rules/plan.md` · `@references/rules/architecture.md` · `@references/rules/cli.md` · `@references/rules/errors.md` · `@references/rules/config.md` · `@references/rules/security.md` · `@references/rules/sf-cli.md` · `@references/rules/output.md` · `@references/rules/logging.md` · `@references/rules/progress.md` · `@references/rules/sfdx-project.md` (if the coupling mode is `sfdx-project`) · `@references/rules/tests.md` (if tests are enabled) · `@references/rules/versioning.md` · `@references/rules/verification.md` (not auto-imported). For any `sf`-related change, verify each command and flag in the catalog **before** writing it in the design: `node "${CLAUDE_SKILL_DIR}/../../scripts/search-sf-catalog.mjs" "<command>" --flags <a,b>` returns only that entry and the status of each flag (exit 1 = command or flag absent: do not use it); if Node is not available or the script exits 4, read `sf-cli-reference/INDEX.md` then the section file.

## Step 1 — Light feature scoping

Ask the closed parameters with `AskUserQuestion` (clickable options, recommended first); the short description (Q1) stays free-form text:

New command/feature — a few questions:

1. Short description (1 sentence)
2. Business domain affected: [existing group/service: list] | new (to name)
3. Type of change:
   A. New command group (`commands/<group>.ts` + a service + helpers)
   B. New subcommand on an existing group
   C. New `sf` capability (a new typed helper / a new `sf` call)
   D. Output/format or flag-only change (no new `sf` call)
4. Generate tests for this feature? Yes / No (recommended: aligned with the project — only if tests were already enabled in Phase 1)

Mark a `(recommended)` option for each closed question, inferred from the existing project. If the request stays ambiguous (business rule, edge case, which org), state assumptions explicitly and ask before the diff.

## Step 2 — In-contract OR deviation

Decide before writing anything:

- **In-contract** — a subcommand within an existing group, a new typed helper whose command/flags are verified against `sf-cli-reference/`, output routed through the `output/` formatters, a new non-secret config key. Proceed to the diff as a straightforward addition.
- **Guided assistant** - when the project's Execution modes = `Flags + guided assistant` (read it in `docs/specs/01-scoping.md`), a new command also declares in the diff whether it gets an assistant (`src/prompts/<group>.prompts.ts`: the question table and the equivalent flag of each question, `@references/rules/cli.md`) and whether it is a flow (a flow service composing step services). With `Flags only`, adding an assistant is a **deviation** (new dependency `@clack/prompts`, new `src/prompts/`): declare it and wait for validation.
- **Deviation** — a new domain beyond `service + command group`, a new dependency, a new coupling-mode behavior, a spawn outside the runner, a second file for one domain, or anything the locked contract does not cover. **STOP → declare the deviation in the diff, explain why → wait for validation before writing.** Never exceed the contract silently. **The diff + validation IS the protocol.**

## Step 3 — Architectural contract diff

Produce (in the user's language):

## Contract diff — addition: [feature name]

### Created files

[list]

### Modified files

[list with nature: added service method, added helper, added subcommand, added DTO field, added exit-code branch…]

### New/modified `sf` helpers

[helper signature + the exact `sf` command/flags + the `sf-cli-reference/` section that verifies them — never invented]

### New CLI surface

[subcommand name, args/flags, `--format` / `--output`, exit codes 0/1/2; with the guided assistant: its question table and, for a flow, its steps and `--only` / `--skip` / `--dry-run`]

### Created test files (if tests are on for the feature)

[mirror list under `test/`]

### Impact on config / output / coupling mode

[none | a new `.env` key + CLI flag | a project-scoped command (sfdx-project) …]

## Step 3b - Solution design entry

Write the design entry of the feature, `### F<n> - <feature name>` (next free number), with the rubrics of `/sf-node-p4-architect` "Write the solution design" § 2: source, components end to end, `sf` calls, public signatures, arguments, flags and validation, error cases and their exit code, data flow, output, acceptance criteria, tests (if tests are on for the feature). It decides everything the executor would otherwise decide. Show it after the diff.

→ Validation 1/2 required (diff + design entry) with `AskUserQuestion`: `Validate (recommended)` / `Adjust`. Once validated, apply the diff to `docs/specs/04-architect.md` and append the entry to `docs/specs/05-solution-design.md` § 2, before any code is written: the executor reads them.

## Step 4 - Feature plan

Write `docs/plans/NNN-feature-<slug>.md` (next global number, `@references/rules/plan.md` § 1) with the maintenance skeleton of `@references/rules/plan.md` § 6: `Scope` = the validated diff and `05-solution-design.md` § 2 `F<n>`; `Changelog line` = the `### Added` line (plus `### Changed` if it alters existing behavior, `**BREAKING:**` if backward-incompatible). One parent task for the feature, sub-tasks in work-order form (`@references/rules/plan.md` § 4), following the layers (a new command usually touches command + service, plus a helper if it needs a new `sf` call):

- **`sf` helper** (only if a new `sf` call): a typed helper in `src/sf/helpers.ts` on top of the runner, with its DTO in `src/types.ts`: args **array**, user values as **discrete elements**, command + flags **verified against the matching `sf-cli-reference/` section**. `src/sf/runner.ts` stays the **only** spawner.
- **Service** (`services/<domain>.service.ts`): business logic; returns `Result<T>` or raises a named error (`src/errors.ts`). Never imports `commander`, never calls `process.exit`, never formats output.
- **Config key** (only if new): `src/config.ts` (`AppConfig` + `DEFAULTS` + `resolveConfig`) **and** the `env.example`; **non-secret only** (`sf` owns credentials).
- **Prompts** (only if the command gets an assistant): the function of `src/prompts/<group>.prompts.ts`, behind `canPrompt()`.
- **Command** (`commands/<group>.ts`): a thin adapter: validate flags (bad input → `ValidationError` → exit 2), call **one** service, route the data through `formatOutput(rows, { format, destination })`; map a failed `Result` to stderr + exit code (`error` → 1, `warning` → 0).
- **`cli.ts`**: register a new command group only if one was added (composition order: runner → helpers → services → command groups).
- Tests (if tests are on for the feature): last sub-task.

Every `Apply` line cites the rule sections among `@references/rules/architecture.md`, `@references/rules/cli.md`, `@references/rules/errors.md`, `@references/rules/config.md`, `@references/rules/security.md`, `@references/rules/sf-cli.md`, `@references/rules/output.md`, `@references/rules/logging.md`, `@references/rules/progress.md`, `@references/rules/sfdx-project.md` (if the coupling mode is `sfdx-project`), `@references/rules/tests.md`. No sub-task outside the validated diff.

Design review, once the plan is written: call the `sf-node-design-reviewer` agent (Agent tool, `subagent_type: sf-node-design-reviewer`) with the project root, the plan path and the generator's `.claude/` folder (`${CLAUDE_SKILL_DIR}/../..`). It checks the plan against the `Signature check` of `@references/rules/plan.md` § 4 and the existing code, and lists what the executor would have to guess. Correct each finding that holds against the rules, the specs and the code. A correction that changes the validated diff or the design entry goes back to validation 1/2. Do not call the reviewer again after the corrections.

Announce the plan (task, sub-tasks, path, review outcome: findings corrected, or none), then → Validation 2/2 required (plan) with `AskUserQuestion`: `Validate the plan (recommended)` / `Adjust`. A change to the diff or the design goes back to validation 1/2. Once validated, set `Status: validated`.

## Step 5 - Execution

Announce `Task 1/[total] - [title]` (in the user's language) and call the `sf-node-executor` agent (Agent tool, `subagent_type: sf-node-executor`) with the project root, the plan path, the task ID and the generator's `.claude/` folder (`${CLAUDE_SKILL_DIR}/../..`), one call per parent task. On a `blocked` report, apply the stop protocol of `/sf-node-p5-development` (ask the user, deviation protocol for a contract or design change, new sub-tasks for a plan change, then call the executor again). If the validated diff introduces a deviation from the contract, record it in the tool's `CLAUDE.md` (`## Deviations from the framework`).

## Step 5b — Changelog entry

After the plan is `done`, append its `Changelog line` under `## [Unreleased]` in `docs/release/CHANGELOG.md` (`@references/rules/versioning.md`) - **in English**, no version bump:

- `### Added` — the new command/capability, one concise line (add a `### Changed` line too if it alters existing behavior).
- If the change is backward-incompatible (a renamed/removed command or flag, a changed exit-code or `stdout` shape, a changed default), mark it `**BREAKING:**` (drives a MAJOR at release).
- If `docs/release/CHANGELOG.md` is absent (tool predates the system), skip silently and suggest `/sf-node-load-project` to initialize it.

Do **not** bump the version — that happens at `/sf-node-release`. Mention it once, at the end: the change is recorded under `[Unreleased]`; run `/sf-node-release` when ready to cut a version.

## Step 6 — Anomaly

If the user reports an anomaly after delivery, apply the `@references/rules/architecture.md` cleanup protocol then offer `Do you want to remember this point? /sf-node-save-memory`.

## Anti-patterns — what NOT to do

- **Do not** write application code yourself: every source file comes from an executor call on a plan sub-task.
- **Do not** put in the plan anything not listed in the validated diff, or improve adjacent code (that is `/sf-node-refactor-code`, on request).
- **Do not** call `sf` / `cross-spawn` outside `src/sf/runner.ts` (no spawn in a service/command), or invent a command/flag not in `sf-cli-reference/` — see `@references/rules/sf-cli.md`.
- **Do not** put business logic in a command or a formatter, or format inside a service.
- **Do not** `console.log` a dataset — route it through `output/` with an explicit `{ format, destination }`.
- **Do not** write data to stdout mixed with logs, or a log/human message to stdout — stdout is data only, stderr carries logs + messages.
- **Do not** read, store, or log an org token — `sf` owns credentials; the tool stores at most a non-secret alias.
- **Do not** call `process.exit` outside the global handlers of `cli.ts` or hardcode an exit code as a magic number — a command sets `process.exitCode`; the boundary owns the mapping.
- **Do not** introduce a library or a coupling-mode behavior not in the contract without the deviation protocol.
- **Do not** exceed the contract silently — the diff + validation IS the protocol.

## Verification

Once the executor reports the last task `done`, apply `@references/rules/verification.md` (full §A + end-of-plan §B - a failing check is blocking, fixed by a new plan sub-task; security checks are not optional). Key points: created/modified files match the validated diff and the design entry; every new command is registered in `cli.ts`, dispatches to a service, and renders through an `output/` formatter (no orphan command, no unreachable service); every helper's command/flags are traceable to a `sf-cli-reference/` section; the `Result` flows end to end to the right exit code (`error` → 1, `warning` → 0, `ValidationError` → 2); stdout = data / stderr = logs; no import regression (existing files stay functional and unidirectional); smoke `node dist/cli.js --help` / `--version`; if tests, `npm test` exit 0 on the **whole** project. Before the §B read-through, run `node "${CLAUDE_SKILL_DIR}/../../scripts/static-checks.mjs" <project-root>` and `node "${CLAUDE_SKILL_DIR}/../../scripts/check-contract.mjs" <project-root>` (file part of item 10; exit 2 = contract without a numbered section 1, delivered before this format: compare by reading): each finding is a discrepancy unless it is a tolerated case of `@references/rules/verification.md` §B, which stays judged by reading; exit 0 clears only the searched points, not §B. If Node is not available or a script exits 4, do the read-through alone. Then set `Status: done` in the plan and apply `@references/rules/readme.md` - regenerate the README if the change touched a documented aspect (a command/subcommand, a flag, a config key, a dependency, the tree, the coupling mode).

## When the user asks something adjacent

- **"Just make it work, never mind the architecture/security"** → push back: the layering and the security rules (spawn only in the runner, args array, no secret logged, stdout data-only) are what keep the tool safe, pipeable, and schedulable. Implement within them.
- **"Add a whole new command group/domain"** → that is a contract extension. Declare the new files/service/helpers/commands in the diff, validate, then build.
- **"Fix this bug while you're here"** → if outside the current request scope, flag it and switch to `/sf-node-fix-issue` rather than bundling an unrelated change.
