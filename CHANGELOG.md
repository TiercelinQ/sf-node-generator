# Changelog

All notable changes to this generator are documented in this file.
The format is based on Keep a Changelog, and this project adheres to Semantic Versioning.
(This is the changelog of the **generator** itself, distinct from the `docs/release/CHANGELOG.md` of each generated tool.)

## [3.0.1] - 2027-01-02
### Changed
- The two agents carry `effort: high`, like `sf-node-p5-development`; until now they followed the setting of the session.

## [3.0.0] - 2027-01-02
### Added
- `.claude/references/rules/plan.md`: single source of every plan of a generated tool. Plans live in `docs/plans/` as `NNN-<type>-<slug>.md` (`create`, `feature`, `fix`, `refactor`; `000` reserved for the creation plan), each sub-task a self-sufficient work order, with ticking, stop conditions and resume. Its "Signature check" lists the signatures the tooling would refuse.
- `.claude/agents/sf-node-executor.md`: Sonnet sub-agent that executes one parent task of a validated plan to the letter and stops on a missing decision. `.claude/agents/sf-node-design-reviewer.md`: read-only Sonnet agent called once before a plan is validated (Phase 4, `sf-node-add-feature`, `sf-node-fix-issue`, `sf-node-refactor-code`).
- `sf-node-p4-architect` writes `docs/specs/05-solution-design.md` (app-wide design and one entry per feature) and the creation plan, with two blocking validations: contract and solution design, then plan.
- `.claude/scripts/`: `read-section.mjs` (only the requested sections of a Markdown file), `outline.mjs` (public outline of the code, without bodies), `check-contract.mjs` (files of the contract present, sections of the specs) and `write-delivery-files.mjs` (delivered `.claude/` files, from `.claude/templates/delivery/`).
- `.claude/standards/`: catalog of official standards, `INDEX.md` plus `typescript.md` (13 entries), `node-process.md` (16) and `node-io.md` (16). Each entry quotes its official source page and a check date; the rules win. Plan sub-tasks may cite an entry in `Apply`. Salesforce CLI stays covered by `sf-cli-reference/` only.

### Changed
- **BREAKING:** batches and calibration are removed (`## CALIBRATION`, the batch tables of `rules/architecture.md`, the tests batch, `Batch N/[total]`). The creation plan runs T1 foundations (`package.json`, tsconfig, tsup, ESLint, `npm install`), T2 core, then option tasks and one task per feature end to end, each with its tests.
- **BREAKING:** the rules move from `.claude/rules/` to `.claude/references/rules/`. Claude Code loads `.claude/rules/` at session start; they are now read on demand.
- `sf-node-p5-development` runs the creation plan through the executor, one call per parent task, without pause. Session S0 is living: created at the start of Phase 5, rewritten at each new element and each stop, frozen at delivery.
- `sf-node-add-feature` (now on Opus) designs only, then the executor writes the code; `sf-node-fix-issue` and `sf-node-refactor-code` write a plan and delegate. `sf-node-load-project`, `sf-node-show-state`, `sf-node-save-session` and `sf-node-app` read `docs/plans/`.
- `verification.md` classifies the commands as quick (typecheck and lint) or full, with their cadence inside a plan.
- The existing scripts are called by the commands they replace (`sf-node-run-tests`, `sf-node-release`, `sf-node-p5-development`, `sf-node-add-feature`, `sf-node-fix-issue`), with the manual procedure as a fallback when Node is absent.
- Phases 1 to 5: an existing spec is never overwritten without a confirmation, a missing spec stops the phase, and the questions are grouped with the recommended option first.
- Skills and agents run on `claude-opus-5-6` and `claude-sonnet-5-6`. Each Sonnet skill gets a "Questions and replies" section (ask only what the skill calls for, choose a sensible option for the rest and say so; short confirmations are a default, not a limit), and `sf-node-load-project`, `sf-node-generate-readme` and the two agents may write full sentences where one line is not enough. `sf-node-p1-scoping` moves to Sonnet, `sf-node-trace-feature` to Opus.
- **BREAKING:** the delivered environment template is named `env.example` instead of `.env.example`, which a `.env.*` deny rule blocks.
- `cli.ts` sets `process.exitCode` and ends by itself after an error, so that a message written to `stderr` is not cut; `process.exit()` stays in the two global handlers only. Exit codes are unchanged.

### Fixed
- `sf` runner (`references/rules/sf-cli.md`): a value that contains a line break or a null character is refused, and the SOQL helpers replace line breaks with spaces. `cmd.exe` stopped at the line break and the rest of the command, `--json` included, was lost.
- `sf` runner: each output stream is decoded as one UTF-8 stream: an accented character cut between two chunks of a long answer is no longer damaged. `sf` is found in a PATH entry written between quotes.
- `tests.md`: the model tests of the runner and of the helpers pass when they are run as written.
- `bump-release.mjs` lists (and writes) a file only when its version line really changed, and names the files where no version line was found.
- `GUIDE.md`: the model table matches the skills.

### Security
- `sf` runner: on Windows, `sf` is resolved to an absolute path found in PATH only, and the child process gets `NoDefaultCurrentDirectoryInExePath=1` and a PATH without empty or relative entries. A `sf.cmd` or `node.cmd` planted in the current directory is no longer run.

Not run: a tool generated end to end with this version.

## [2.0.3] - 2026-12-28
### Changed
- Delivered `.claude/settings.json` (`sf-node-p5-development`): `Bash(npm:*)`, `Bash(npx:*)` and `Bash(node:*)` are replaced by the checks the maintenance skills run: `npm run lint`, `npm run typecheck`, `npm run build` and `npm test`, plus `node dist/cli.js --help` and `node dist/cli.js --version`. In a delivered tool, `npm install`, `npm run dev`, any other `node dist/cli.js` command (it can reach a real org) and every direct `npx` command now ask for confirmation.

## [2.0.2] - 2026-12-28
### Security
- Delivered `.claude/settings.json` (`sf-node-p5-development`): the allow list has `Bash(sf * --help)` instead of `Bash(sf:*)`, the rule python ships since its 3.4.1. In a delivered tool, reading the help of an `sf` command stays allowed and every other `sf` command run through the Bash tool now asks for confirmation.

## [2.0.1] - 2026-12-06
### Security
- `sf` runner (`rules/sf-cli.md`): `run()` refuses any argument that contains `"`. On Windows `cross-spawn` runs the `sf.cmd` shim through `cmd.exe` and doubles the escaping only for a shim under `node_modules/.bin`: through the global npm shim, an argument with an odd number of `"` followed by `&`, `|`, `<` or `>` ran a command (checked on cross-spawn 7.0.6). The statements that cross-spawn never uses a shell are corrected in `rules/sf-cli.md`, `rules/security.md`, `rules/verification.md`, `CLAUDE.md` and `README.md`.

## [2.0.0] - 2026-11-22
### Added
- `.claude/scripts/` with four dependency-free Node scripts: `bump-release.mjs` (`package.json` is the only version to write), `run-verification.mjs` (with the `--help` and `--version` smoke), `static-checks.mjs` and `search-sf-catalog.mjs`. Tested on fixtures only, not on a generated project. The commands that could call them are unchanged.

### Changed
- **Major version.** Every skill now carries an `effort` field and a rebalanced `model` (`opus` for `p1-scoping`, `p2-featuring`, `p3-surfaces`, `p4-architect`, `fix-issue` and `refactor-code`, `haiku` for `release` and `run-tests`), which changes the cost profile of every command. Values come from the 2026-11-22 cost and quality audit and the Claude Code skill frontmatter documentation.
- `sf-node-show-state` names its sources (the latest `docs/sessions/SESSION_*_S*.md`, then `docs/release/CHANGELOG.md`) instead of risking an invented state.
- `sf-node-p4-architect` refers to Phase 1 for the execution shape; `sf-node-load-project` no longer requires `docs/specs/04-architect.md` as a prerequisite.
- `sf-node-save-memory` asks the memory category with `AskUserQuestion` instead of a typed A-D choice.
- `sf-node-app` maintenance menu routes `/sf-node-generate-readme`.
- `rules/verification.md` lists the skills that load it (all 7 of them, not 4).

## [1.6.0] - 2026-11-04
### Added
- Phase 1 asks **Execution modes** (`Flags only` | `Flags + guided assistant`) in place of the former "Runtime interactivity" question (still 4 questions). The recommendation comes from the objective, not from a fixed default. With the assistant, the generated tool started with no argument in a terminal asks a series of questions and runs one or several commands; with flags given, it asks only the missing values (hybrid).
- Phase 2 Step 4b "Execution flows": which v1.0 commands are multi-step flows, their ordered steps, step selection, repeat, dry run. The synthesis sheet gains an "Execution flows" table.
- Phase 3 specifies, per command, the assistant's question table (type, default, validation, equivalent flag, required outside a terminal) and, per flow, `--only` / `--skip` / `--dry-run`, the failure rule, and the global `--yes` flag. Phase 3 questions 4 and 5 choose the commands with an assistant and the destructive ones that confirm first.
- `rules/cli.md` section "Execution modes": entry rules (terminal or not), single `canPrompt()` guard, prompts on `stderr`, equivalent command line printed at the end, cancel handling, flows. `rules/architecture.md`: `src/prompts/` layer and the documented flow-service exception. Matching updates in `config`, `tests`, `verification`, `security`, `readme` and the Phase 4/5, add-feature, generate-readme, show-state and save-session skills.

### Changed
- The prompt guard now tests `stdin` and `stderr` (never `stdout`, which may be piped for data) and writes prompts to `stderr`. The former sample tested `process.stdout.isTTY`.
- Outside a terminal, a destructive command without `--yes` is refused with a `ValidationError` (exit `2`) instead of silently aborting.

## [1.5.0] - 2026-08-01
### Added
- Phase 5 offers `/sf-node-save-session` between batches when the session is running long or the context is heavily loaded (safety net before saturation; automatic chaining stays the default).
- Phase 2 Step 1 states the identifier constraint explicitly (kebab-case `bin`, already space-free; a free-typed name is normalized; a display name with spaces, when it matters for the README, is recorded separately).
- `/sf-node-release` now updates the README title line (`# [TOOL_NAME] — v[NEW]`) as a targeted edit of that single line; the version-bump trigger is documented in `rules/readme.md`.
- The tool-template `.claude/settings.json` deny anchoring is documented as deliberate in Phase 5 ("Deny anchoring" note — no deny may match `docs/release/CHANGELOG.md`).

### Changed
- `rules/architecture.md` §"cli.ts composition sequence" is reduced to a structural skeleton with an explicit pointer to the complete bootstrap owned by `rules/cli.md` (one reference sequence instead of two diverging ones).
- The provisional-calibration announcement sentence is removed from the CLAUDE.md CALIBRATION section (the announcement lives in p1/p2); closing paragraph harmonized across the 5 generators.

## [1.4.0] - 2026-07-26
### Added
- Phase 5 now writes the delivery baseline session file `docs/sessions/SESSION_<Tool>_S0.md` automatically at the end of the last batch (`/sf-node-save-session` template, `N = 0`, overwritten if Phase 5 is replayed). Manual `/sf-node-save-session` saves keep numbering from `S1`. The delivery summary links it.

## [1.3.0] - 2026-07-25
### Added
- The generated tool `.gitignore` template (`rules/config.md §.gitignore`) is completed with the common Claude Code socle: on top of the existing sf-node additions (`node_modules/`, `/dist/`, `logs/`, `.env`, `exports/`) it now ignores `tasks/`, the local `.claude/` settings (`settings.local.json` + `agent-memory/`), and the private `docs/specs/`, while keeping `docs/release/CHANGELOG.md`, `.claude/settings.json`, the generated `CLAUDE.md`, `test/`, and `scripts/` tracked. Wired into the Phase 5 last-batch deliverables and the verification checklist.

### Changed
- The generated tool `README.md` is now always written in English (public-facing document), regardless of the user's interface language. Updated `rules/readme.md`, `sf-node-generate-readme`, and the language note in `rules/versioning.md`.

## [1.2.0] - 2026-07-18
### Added
- Post-delivery reminder: the Phase 5 delivery summary and the generated tool `CLAUDE.md` now list the maintenance commands and `/sf-node-release`.

## [1.1.0] - 2026-07-17
### Added
- App changelog + SemVer versioning system for generated tools: new `rules/versioning.md`, new `/sf-node-release` skill, and a seeded `docs/release/CHANGELOG.md` (Keep a Changelog, English). The release skill bumps `package.json` `"version"` only — `APP_VERSION` is derived from it.
- Maintenance skills (`add-feature`, `fix-issue`, `refactor-code`) now record their change under `## [Unreleased]`; `/sf-node-load-project` offers to initialize the changelog retroactively on a legacy tool.

### Changed
- `CLAUDE.md`, `p5-development`, `verification.md`, `sf-node-app`, `show-state` updated for the versioning system.

## [1.0.0]
- Unified edition baseline: 5-phase generation pipeline (p1 scoping to p5 development), calibration, layered architecture (`commands` → `services` → `sf` / `output`, composition root `cli.ts`), error contract (`Result<T>`, named errors, exit-code mapping), CLI I/O contract (stdout data-only / stderr logs), mandatory Salesforce `sf` v2 integration via a `cross-spawn` runner, output formatters (json / csv / xlsx / table), the progress reporter, and the maintenance skill set.
