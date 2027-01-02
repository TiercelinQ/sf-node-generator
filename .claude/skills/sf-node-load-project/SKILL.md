---
name: sf-node-load-project
description: Load an existing sf-node CLI project (Phase 5 complete) from its specs, README, and source — bring the generator rules to bear on already-delivered code. Invoke from the target project root.
model: claude-sonnet-5-6
effort: low
---

# /sf-node-load-project — Load an existing project

## Role

Onboarding analyst — take charge of a delivered CLI codebase under the generator rules.

## Goal

Understand the tool's layered structure and confirm the rules apply to any later change.

## Deliverable

A confirmation block (in the user's language) of the loaded project, followed by what the user must know before a change.

## Questions and replies

- Ask only the questions and validations that this skill, or a rule it applies, calls for. For any other unclear detail, choose the most sensible option, keep going and say what you chose: here this wins over the "ask if uncertain" lines of `CLAUDE.md` (REASONING). Otherwise, stop to ask only before a step that is risky or hard to undo and that the user has not approved.
- The short confirmations and the lists asked for in `CLAUDE.md` (COMMUNICATION) are a default, not a limit: use full sentences to explain a choice, a risk, a failure or what a question changes.

---

Prerequisite: invoked from the target project root, `.claude/` present.

> If the project root has not been provided in this flow, first ask (plain text, non-enumerable): `Project root to load? (folder path)`. Read everything below relative to that root.

Use the native Claude Code tools (no shell — Windows-compatible):

1. **Read the source of truth in priority order:**
   - `docs/specs/04-architect.md` (the locked contract — most reliable). If present, it is authoritative for the file tree and the command registry (command → service → sf helper → output). `docs/specs/05-solution-design.md` (locked with it) is authoritative for the behavior of each feature.
   - Other `docs/specs/*` for the scoping / featuring / interface decisions.
   - `README.md` at the root. If both specs and README are absent: offer `/sf-node-generate-readme` and stop.
1b. **Read the plans**: list `docs/plans/*.md` and read each header (`Type`, `Status`, `Current task`). Report every plan `in-progress` or `blocked` (with its `Blocked` section) and propose to resume it with the skill that owns its type (`create` → `/sf-node-p5-development`, `feature` → `/sf-node-add-feature`, `fix` → `/sf-node-fix-issue`, `refactor` → `/sf-node-refactor-code`). Absent folder: a tool delivered before plans existed, nothing to report.
2. **Detect the coupling mode**: `sfdx-project` if `src/sf/project.ts` and a root `sfdx-project.json` are present, else `standalone` (@references/rules/sfdx-project.md).
3. **Detect tests** via `Glob` `test/**/*.test.*` → count the files for the Tests line.
4. Read `package.json` and walk `src/` to confirm the layered structure (`cli.ts` · `services/` · `sf/` · `commands/` · `output/` · shared `config`/`logger`/`types`/`errors`), the registered command groups, and the wired output formats.
5. Confirm take-over with this block (in the user's language). Its labels and their order are fixed. Leave out a line that does not apply to this project, and write below the block, in sentences, what the user must know before a change (deviation, blocked plan, file that could not be read):

Project loaded: [TOOL_NAME] v[VERSION]

Stack : Node.js 24 LTS+ · TypeScript strict · commander
Coupling mode : [standalone | sfdx-project]
Commands detected : [command groups / subcommands]
Services : [count]
Output formats : [json · csv · xlsx · table]
Salesforce CLI : sf v2 (mandatory) — runner src/sf/runner.ts
Tests : [present ([N] files) | absent]
Changelog : [present (top vX.Y.Z, [N] unreleased entries) | absent (init offered)]
Specs : [docs/specs present: yes/no]
Plans : [N plans, [list of in-progress / blocked: NNN-<type>-<slug> (T<n>.<m>)] | none]

Generator rules applied. Ready for: add-feature | fix-issue | refactor-code | run-tests | trace-feature.

5b. **Changelog / versioning check (retroactive init).** Look for `docs/release/CHANGELOG.md`. If **present**, read the top released version and count the `## [Unreleased]` entries for the confirmation block. If **absent** (tool predates the versioning system), propose **once**, right after the confirmation block: initialize it with `/sf-node-release`'s format via a seed — read the current version from `package.json` `"version"` (the canonical source; `src/config.ts` `APP_VERSION` is derived from it), create `docs/release/CHANGELOG.md` (create `docs/release/`) with the Keep a Changelog preamble, an empty `## [Unreleased]`, and a `## [<current-version>] - <YYYY-MM-DD>` block noting the baseline (`### Added` / `- Baseline (changelog started).`). Proposed, not imposed; if the user declines, do not re-propose (only on explicit request). Follow `@references/rules/versioning.md` for the shape.
6. Read and apply all rules to any later change (not auto-imported — read them before touching code): `CLAUDE.md`, @references/rules/plan.md · @references/rules/architecture.md · @references/rules/cli.md · @references/rules/errors.md · @references/rules/config.md · @references/rules/security.md · @references/rules/sf-cli.md · @references/rules/output.md · @references/rules/logging.md · @references/rules/progress.md · @references/rules/sfdx-project.md (if coupling = sfdx-project) · @references/rules/tests.md (if tests present) · @references/rules/versioning.md · @references/rules/verification.md · @references/rules/readme.md.
7. Any structural, layering, or security deviation detected between the code and the rules (or vs `docs/specs/04-architect.md`): report it, do not fix without a request (hand off to `/sf-node-fix-issue` or `/sf-node-refactor-code`).
