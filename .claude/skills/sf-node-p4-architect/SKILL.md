---
name: sf-node-p4-architect
description: Phase 4 of the sf-node generation cycle — complete architectural contract (file tree + role of each file, command registry command→service→sf→output, Result<T> + named errors, config keys, coupling mode, output formatters, source→test mapping), complete solution design (tool-wide design and one design entry per feature), both locked after validation, then the creation plan derived from them and validated before Phase 5.
model: claude-opus-5-6
effort: high
---

# /sf-node-p4-architect — Architectural contract

## Role

Software architect - design the locked structure, the complete solution and the plan the whole build will follow to the letter.

## Goal

Produce a complete, unambiguous contract and solution design that leave no decision to the developer, then derive from them a plan of self-sufficient work orders.

## Deliverable

`docs/specs/04-architect.md` + `docs/specs/05-solution-design.md` (locked) + `docs/plans/000-create-<app-slug>.md` (validated), all written in the user's language.

---

**Phase banner (show first)** — before anything else, output the phase banner as plain Markdown in the user's language, **never inside a code block or fenced block**. Three blocks, each on its own line: (1) H2 heading: Phase 4/5 — Architecture; (2) progress line: Scoping ✓ · Features ✓ · Surfaces ✓ · ▶ Architecture · Development; (3) intent in italics: Lock the contract and the solution design, then plan the build. Use the label `Surfaces` in the progress map. See `## PIPELINE` in `CLAUDE.md`.

**Preconditions** - `docs/specs/01-scoping.md`, `02-featuring.md` and `03-surfaces.md` must exist. If one is missing: stop, name the missing file and the phase that writes it, and point to `/sf-node-show-state`. Never rebuild a missing spec from memory. If `docs/specs/04-architect.md` already exists, ask with `AskUserQuestion` before going further: `Keep the existing contract (recommended)` / `Rebuild it`. Same question for `docs/specs/05-solution-design.md` and for `docs/plans/000-create-*.md` when they exist; rebuilding the contract rebuilds the design and the plan too.

At start: read `@references/rules/architecture.md` (layer tree, layering contract), `@references/rules/cli.md` (composition root, exit codes), `@references/rules/sf-cli.md` (runner, typed helpers, starter scaffold) and `@references/rules/plan.md` (plan format, work-order anatomy) and `standards/INDEX.md` (official standards catalog, cited by entry in the plan). Read `@references/rules/output.md`, `@references/rules/progress.md`, `@references/rules/config.md`, `@references/rules/errors.md` and `@references/rules/security.md` before writing the solution design: its entries apply them. **If the coupling mode is `sfdx-project` (Phase 1), also read `@references/rules/sfdx-project.md`** (project detection, `deploy` / `retrieve`). **If tests were enabled (Phase 1), read `@references/rules/tests.md`.** Read `docs/specs/01-scoping.md` through `03-surfaces.md` for the validated decisions (coupling mode, output formats, execution modes, tests, the execution flows, and the full command surface). In `@references/rules/cli.md`, the assistant sections matter only when Execution modes = `Flags + guided assistant`.

Present (in the user's language, as plain Markdown — never inside a code block):

1. **Complete project tree** (model: `@references/rules/architecture.md`), tailored to the chosen commands, coupling mode, and execution shape, as a `| Path | Role |` table: one row per file, path relative to the project root, conditional files only when their option is on. Conditionals:
   - `src/sf/project.ts` and `src/sf/project-commands.ts` ship **only** in `sfdx-project` mode; in `standalone` mode `src/sf/` is `runner.ts` + `helpers.ts`.
   - `scripts/` exists **only** when the execution shape (Phase 1) includes standalone one-off scripts.
   - `test/` exists **only** when tests were enabled in Phase 1.
   - `src/progress.ts` (the runtime progress reporter) ships in **every** tool — steps/spinner + bar on `stderr`, auto-TTY, `--no-progress` (`@references/rules/progress.md`).
   - `src/prompts/` (`guard.ts` + one `<group>.prompts.ts` per command group that has an assistant) ships **only** when Execution modes = `Flags + guided assistant`; each flow from Phase 2 adds one `src/services/<flow>.service.ts` that composes the step services, called by one command (`@references/rules/cli.md`, `@references/rules/architecture.md`). With `Flags only`, none of these exist.
   - One `src/services/<domain>.service.ts` + one `src/commands/<group>.ts` per domain/group from the interface spec; the `output/` formatters that ship come from Phase 1/3.

2. **Command registry table** — every command from `docs/specs/03-surfaces.md`, mapped end-to-end:

| Command              | Service                   | `sf` helper(s)                                           | Output formatter (default) |
| -------------------- | ------------------------- | -------------------------------------------------------- | -------------------------- |
| `org list`           | `OrgService.listOrgs()`   | `SfHelpers.listOrgs()` (`sf org list`)                   | `table`                    |
| `org use <alias>`    | `OrgService.setDefault()` | `SfHelpers.setDefaultOrg()` (`sf config set target-org`) | `table`                    |
| `data query <soql>`  | `DataService.query()`     | `SfHelpers.query()` (`sf data query`)                    | _(Phase 3 default)_        |
| `data export <soql>` | `DataService.export()`    | `SfHelpers.bulkExport()` (`sf data export bulk`)         | `csv` / `json` → file      |
| `<group> <verb>`     | `…Service.…()`            | `SfHelpers.…()` (`sf …`)                                 | _(Phase 3 default)_        |

Every helper's `sf` command/flags trace to a `sf-cli-reference/` section (`@references/rules/sf-cli.md`) — no invented flag. `node "${CLAUDE_SKILL_DIR}/../../scripts/search-sf-catalog.mjs" "<command>" --flags <a,b>` returns only that entry and the status of each flag (exit 1 = command or flag absent: do not use it); if Node is not available or the script exits 4, open the section file. `data export` writes via `sf data export bulk --result-format csv|json --output-file` (Bulk API, **not** the `output/` formatters), so its formats are `csv` / `json` only; `xlsx` is available exclusively on the query path (`data query -f xlsx -o <file>` → `formatOutput`, `@references/rules/output.md`). **If `sfdx-project`**: add the `deploy` / `retrieve` rows (`SfProjectCommands.deployStart()` / `retrieveStart()` → `sf project deploy start` / `sf project retrieve start`, `@references/rules/sfdx-project.md`).

**If the guided assistant is enabled**, add to this table: a column **Assistant** (the `src/prompts/<group>.prompts.ts` function that collects the command's inputs, or `none`), and one row per flow whose **Service** is the flow service, with its ordered steps listed (each step = one injected service method). The question tables, flags (`--only`, `--skip`, `--dry-run`, `--yes`) and the failure rule come from `docs/specs/03-surfaces.md`.

3. **Error model** — the `Result<T>` contract in `src/types.ts` (`ok: true; data` | `ok: false; error: { kind: "error" | "warning"; message; detail? }`) plus the named errors in scope in `src/errors.ts`: `SfCliNotFoundError`, `SfCommandError`, `ValidationError` (+ `ProjectNotFoundError` in `sfdx-project` mode). State the **exit-code mapping at the boundary** (`@references/rules/cli.md`, `@references/rules/errors.md`): thrown errors via the single `toExitCode` (`ValidationError`/commander usage → `2`, else `1`); returned `Result` failures via the fixed `warning → 0` / `error → 1`; success → `0`. `process.exit` only in the global handlers of `cli.ts`; global `uncaughtException` / `unhandledRejection` handlers mandatory.

4. **Config keys table** — the `AppConfig` cascade (`@references/rules/config.md`): each key, its `.env` variable, its global CLI flag, type, and default:

| Key          | `.env`           | CLI flag        | Type          | Default      |
| ------------ | ---------------- | --------------- | ------------- | ------------ |
| `targetOrg`  | `SF_TARGET_ORG`  | `--target-org`  | string        | `sf` default |
| `exportDir`  | `EXPORT_DIR`     | `--export-dir`  | string        | `exports`    |
| `apiVersion` | `SF_API_VERSION` | `--api-version` | string        | `sf` default |
| `pageSize`   | `SF_PAGE_SIZE`   | `--page-size`   | positive int  | `2000`       |
| `logLevel`   | `LOG_LEVEL`      | `--log-level`   | pino level    | `info`       |
| `sfPath`     | `SF_CLI_PATH`    | `--sf-cli-path` | absolute path | `PATH`       |

Non-secret only — `sf` owns credentials in the OS keychain; the tool stores at most a non-secret alias (`@references/rules/security.md`). `.env` is loaded natively (`process.loadEnvFile()`), no `dotenv`.

5. **Coupling mode** — `standalone` or `sfdx-project` (fixed in Phase 1), materialized as `COUPLING_MODE` in `config.ts`. **If `sfdx-project`**: the project detection is part of the contract — `detectSfdxProject(process.cwd())` resolved once at startup in `cli.ts`, a missing/invalid `sfdx-project.json` → fatal `ProjectNotFoundError` + non-zero exit; `.forceignore` delegated to `sf`; the default package directory read from `packageDirectories` (never hardcoded). File: `src/sf/project.ts` (`@references/rules/sfdx-project.md`).

6. **Output formatters in scope** — which of `json` / `csv` / `xlsx` / `table` ship (from Phase 1/3), each a file in `src/output/` behind the single `formatOutput(rows, { format, destination })` dispatch. `output/` imports only `types` (pure presentation, no `sf`/service dependency). `xlsx` requires a file destination (`@references/rules/output.md`).

7. **Source → test mapping** (only if tests enabled in Phase 1) — each source module → its `test/…test.ts` file, mirroring `src/` (`@references/rules/tests.md`): `test/sf/runner.test.ts` (mock `cross-spawn`), `test/sf/helpers.test.ts` (fake `SfRunner`), `test/services/*.service.test.ts` (fake `SfHelpers`), `test/output/*.test.ts`, `test/config.test.ts` (+ `test/sf/project.test.ts` in `sfdx-project` mode; + with the guided assistant `test/prompts/*.test.ts` with a mocked `@clack/prompts` and the guard cases, and `test/services/<flow>.service.test.ts` with fake step services).

8. **Solution design** (see "Write the solution design" below for the content): the tool-wide design, then one design entry per feature. A feature = one v1.0 command of `02-featuring.md` outside the starter scaffold, or one flow. Show it after the tables, feature by feature.

**→ Validation 1/2 required (contract + solution design).** Ask with `AskUserQuestion`: `Validate the contract and the solution design (recommended)` / `Adjust`. On `Adjust`, take the change as free text, apply it, show only the changed parts, and ask again. Repeat until validated. Once validated, the contract and the solution design are locked.

Any deviation (merge, split, rename, addition, removal of a file, a command, a flag, a service, an `sf` helper, an output formatter, a config key, or a library, or a change to a solution design entry) requires:

1. Stop.
2. Declare the deviation + justification.
3. Validation before resuming.

**Blocking rule**: do not chain to Phase 5 until both validations (contract + solution design, then plan) are explicit.

## Write the spec

Once validated, write the full contract to `docs/specs/04-architect.md` (in the user's language), with these sections in this order. Headings are `## N. <title>`: translate the title, keep the number, because the numbers are the language-independent anchors read by `.claude/scripts/check-contract.mjs`. A section whose option is off holds one line, `None (<option> off).`

1. File tree - the `| Path | Role |` table, each path in backticks.
2. Command registry - the commands table, with the Assistant column and the flow rows if the guided assistant is on.
3. Error model - `Result<T>`, named errors, exit-code mapping.
4. Config keys - the `AppConfig` table.
5. Coupling mode - `standalone` or `sfdx-project`, with the project detection in the second case.
6. Output formatters - the formatters in scope and the default format.
7. Source → test mapping - `| Source | Test |` table.
8. Locked options - coupling mode, output formats, tests, execution modes, execution shape, distribution, config strategy and validated libraries, as validated in Phases 1 to 3.

This file is the **locked source of truth** re-read by `/sf-node-p5-development`, `/sf-node-load-project`, `/sf-node-show-contract`, `/sf-node-add-feature`, and `/sf-node-refactor-code`.

## Write the solution design

Write `docs/specs/05-solution-design.md` (in the user's language) right after the contract. It decides everything the developer would otherwise decide: if a line is about to say "as appropriate", "etc." or "handle errors", decide instead. Headings `## N. <title>`: translate the title, keep the number (language-independent anchors read by `.claude/scripts/check-contract.mjs`).

1. Tool design - tool-wide decisions, each one concrete:
   - Data flow: the path of a command line through `cli.ts`, command, service, `sf` helper and runner, then back to the `output/` formatter and the exit code.
   - State: what the tool reads and keeps: `AppConfig` keys and their origin, files read or written under `exportDir`, nothing else (no cache, no token).
   - Errors: every named error class of `src/errors.ts`, its `stderr` message and the exit code it maps to (`@references/rules/errors.md`).
   - Logging and progress: the business steps logged at `info` (`@references/rules/logging.md`) and the operations wrapped in a `progress.step` or a `progress.bar` (`@references/rules/progress.md`).
   - Security: the validation of each kind of input (flag, positional argument, prompt answer, `sf` result, imported file), path confinement under `exportDir` (`@references/rules/security.md`).
   - Core and starter signatures: constructors and public methods of `SfRunner`, `SfHelpers`, `OrgService` and `DataService`, the `register<Group>Commands` functions, `resolveConfig`, `formatOutput`, and the DTOs of `src/types.ts` (+ `detectSfdxProject` and `SfProjectCommands` in `sfdx-project` mode), taken from the rules and completed where a rule shows only an excerpt.
   - Tool conventions: naming of the command groups, services and DTOs, language of the `stderr` messages.
2. Feature design - one entry per v1.0 command of `02-featuring.md` outside the starter scaffold, and one per flow, headed `### F<n> - <feature name>`, numbered in the plan order:
   - Source: the `02-featuring.md` command and its MoSCoW priority.
   - Components end to end: `sf` helper, service, prompts function if any, command, output formatter, DTOs - each a path or name of the contract.
   - `sf` calls: each command with its exact flags and the `sf-cli-reference/` section it comes from, the fields read in its result, and, for a SOQL query, the object fields confirmed with `sf sobject describe` (`@references/rules/sf-cli.md` § Command catalog); without an authenticated org, ask the user to confirm them before the validation.
   - Public signatures: TypeScript signatures of the helper, service and prompts functions and of the command registration, each passing the `Signature check` of `@references/rules/plan.md` § 4.
   - Arguments, flags and validation: each positional argument, flag and prompt answer with its type, default and the checks the command applies (required, bounds, enum, path confinement).
   - Error cases: each case, the `Result` kind or the error class raised, the `stderr` message, the exit code (`0`, `1` or `2`).
   - Data flow: the numbered steps of the main scenario. For a flow: the ordered steps, each with the service method it calls, and the effect of `--only`, `--skip`, `--dry-run` and of a failed step.
   - Output: the columns or fields of the rows passed to `formatOutput`, the default format and destination.
   - Acceptance criteria: from `02-featuring.md` and the exit conditions of `03-surfaces.md`, made checkable.
   - Tests (only if tests are on): test files and the behaviors each one asserts (`@references/rules/tests.md`).

Like the contract, the solution design is **locked**: any later change follows the deviation protocol above.

## Write the plan

Once validation 1/2 is given, derive `docs/plans/000-create-<app-slug>.md` from the contract and the solution design, following `@references/rules/plan.md` (§ 5 creation plan, § 4 work-order anatomy). The plan adds no decision: every `Files`, `Implement` and `Apply` line traces to the contract, the design or a rule. In `Apply`, cite next to the rule sections the `standards/` entries that govern the sub-task (open only the entries the `INDEX.md` map points to), and the `sf-cli-reference/` section of the command for a sub-task that writes an `sf` call. `Status: draft`.

Design review, once the plan is written: call the `sf-node-design-reviewer` agent (Agent tool, `subagent_type: sf-node-design-reviewer`) with the project root, the plan path and the generator's `.claude/` folder (`${CLAUDE_SKILL_DIR}/../..`). It checks the design and the plan against the `Signature check` of `@references/rules/plan.md` § 4 and lists what the executor would have to guess. Correct each finding that holds against the rules and the specs. A correction that changes `04-architect.md` or `05-solution-design.md` is a deviation: show only the changed parts and go back to validation 1/2. Do not call the reviewer again after the corrections.

Announce it in the user's language: the list of parent tasks (`T<n> - <title>`, sub-task count), the review outcome (findings corrected, or none), then the path of the plan file.

**→ Validation 2/2 required (plan).** Ask with `AskUserQuestion`: `Validate the plan (recommended)` / `Adjust`. On `Adjust`, apply the change and ask again; a change that alters the contract or the solution design goes back to validation 1/2. Once validated, set `Status: validated`.

→ Chain to `/sf-node-p5-development` after validation.
