# Plan rules - sf-node CLI tool

> Single source of truth for every plan of a generated tool: naming, format, work-order anatomy, ticking, stop conditions and resume. Referenced by `/sf-node-p4-architect`, `/sf-node-p5-development`, the `sf-node-executor` agent, `/sf-node-add-feature`, `/sf-node-fix-issue`, `/sf-node-refactor-code`, `/sf-node-load-project`, `/sf-node-show-state`, `/sf-node-save-session` and `/sf-node-app` - never duplicated in them.
> Principle: the architect decides everything, the executor decides nothing. A plan carries no decision of its own: every line traces to the contract (`docs/specs/04-architect.md`), the solution design (`docs/specs/05-solution-design.md`) or a rule.

---

## 1. Location and naming

- Every plan lives in `docs/plans/` at the project root, one file per plan, named `NNN-<type>-<slug>.md`.
- `NNN`: global sequence on 3 digits, all types together. Next number = highest `NNN` found in `docs/plans/*.md` + 1. The file order is the history of the tool.
- `<type>`: fixed English token, never translated - `create`, `feature`, `fix`, `refactor`.
- `<slug>`: kebab-case ASCII, no accents, from the plan title (e.g. `export-csv`).
- `000` is reserved for the creation plan, unique per tool: `000-create-<app-slug>.md`, `<app-slug>` = the tool name in kebab-case. It is frozen once every box is ticked; only an explicit user request starts a new creation cycle.
- The status lives in the plan header, never in the file name: S0, the changelog and the solution design link to plans by name.
- `docs/plans/` is covered by the `docs/*` rule of `.gitignore` (`@references/rules/config.md` § `.gitignore`), like the specs. Do not add a negation for it.

## 2. Roles

- **Architect** (Opus) writes the plan: `/sf-node-p4-architect` for `000-create`, `/sf-node-add-feature`, `/sf-node-fix-issue` and `/sf-node-refactor-code` for maintenance plans. The user validates the plan (`AskUserQuestion`) before any execution.
- **Executor**: the `sf-node-executor` agent (`.claude/agents/sf-node-executor.md`, Sonnet) runs **one parent task per call**, in a fresh context. It never talks to the user.
- **Caller**: the skill that owns the plan (p5 for `000-create`, the maintenance skill otherwise). Before each call it announces `Task N/[total] - [title]` (in the user's language), then calls the executor with the project root, the plan path, the task ID and the generator's `.claude/` folder (`${CLAUDE_SKILL_DIR}/../..`, where the rules live), reads the report, and chains to the next task without pause. On a stop it asks the user, applies the answer (section 8) and calls the executor again.

## 3. Plan format

The body is written in the user's language. Header keys, status values, section anchors `T<n>` and the `Blocked` heading stay in English: they are read by the skills whatever the language.

```markdown
# Plan NNN - <title>

Type: create | feature | fix | refactor
Status: draft | validated | in-progress | blocked | done
Sources: docs/specs/04-architect.md · docs/specs/05-solution-design.md [§2 F<n> for a feature plan]
Current task: T<n>.<m>
Updated: YYYY-MM-DD

## T1 - <title>

- [ ] T1.1 <sub-task title>
  - Files: `<path>`, `<path>`
  - Implement: <what, with the signatures copied from the design>
  - Apply: `@references/rules/<file>.md` § <heading>, ...
  - Done when: `verification.md` §B items <n>, <n>; <specific check if any>

## Blocked

(empty while nothing blocks; otherwise: sub-task, command output quoted, cause, attempts made, question for the user)
```

Status changes: `draft` → `validated` (user validation) → `in-progress` (first tick) → `done` (last box ticked and the verification of the plan passed). `blocked` is set by the executor on a stop and reset to `in-progress` by the caller once the user has answered.

## 4. Work-order anatomy (sub-task)

Each sub-task is a self-sufficient work order. The executor reads it, the design entry it points to and the rule sections it cites, and nothing else is needed.

- **Files**: exact paths, each present in the contract tree (`04-architect.md` § 1). A file absent from the contract is a contract deviation, decided by the architect before the plan is validated, never by the executor.
- **Implement**: what to write, precise enough to leave no choice: public signatures, command names, arguments and flags with their validation, the `sf` command and flags called, error cases with the `stderr` message and the exit code of each one, copied or referenced from `05-solution-design.md` (§ 1 for tool-wide design, § 2 `F<n>` for a feature). Forbidden wording: "as needed", "etc.", "handle errors" without naming them, "choose a suitable...".
- **Apply**: the rule sections that govern this change, cited by file and heading (e.g. `@references/rules/errors.md` § Rules, `@references/rules/security.md` § 2. Input validation). When an official standard governs the change, `Apply` also cites its entry, `standards/<file>.md` § `<ID>` (catalog: `standards/INDEX.md`); the rule wins over the entry. A change that calls `sf` also cites the `sf-cli-reference/` section of the command (e.g. `sf-cli-reference/data.md` § 8). The executor loads only these sections and entries, by heading with `scripts/read-section.mjs`, plus the always-on reminders of section 5.
- **Done when**: the `verification.md` §B items to read through for this sub-task, plus any specific check (e.g. "command registered in `cli.ts` and listed by `--help`").
- Size: one coherent change, usually 1 to 3 files. A sub-task never spans two features.
- **Signature check**: the executor may not change a signature, so one the tooling refuses stops the task. Before the plan is validated, every signature in `05-solution-design.md` and in the `Implement` lines passes these checks:
  - no `any`, explicit or implied (TypeScript strict);
  - no reserved word of strict mode as a name (`arguments`, `eval`, `implements`, `interface`, `let`, `package`, `private`, `protected`, `public`, `static`, `yield`);
  - every class the plan creates has its constructor written out (parameters and types), the tool core of T2 included: the executor never defines one;
  - every public signature typed (parameters and return); a service and a prompts function return `Promise<Result<T>>` with `T` named in `src/types.ts` (or, for a prompts function, in its own file), and external data (`sf` result, project file, imported file) is typed `unknown` until a guard validates it (`@references/rules/security.md` § 2);
  - a parameter the body does not use is prefixed `_`: `noUnusedParameters` and ESLint refuse it otherwise (`@references/rules/config.md` § `eslint.config.mjs`).

## 5. Creation plan (`000-create-<app-slug>.md`)

Derived by `/sf-node-p4-architect` from the validated contract and solution design. Task order:

1. **T1 - Foundations**: `package.json` (identity, `"type": "module"`, `bin`, `engines`, every dependency of the contract with `@clack/prompts` only for the guided assistant, the scripts of `@references/rules/config.md` § `package.json`, `"test"` only if tests), `tsconfig.json`, `tsup.config.ts`, `eslint.config.mjs`, `.prettierrc`, `env.example` (`@references/rules/config.md` § `.env`), `.gitignore` (`@references/rules/config.md` § .gitignore), `vitest.config.ts` only if the contract lists it (`@references/rules/tests.md`), then `npm install`. No source file yet: T1 is done when `npm install` exits 0.
2. **T2 - Tool core**: `src/types.ts` (`Result<T>` and the shared DTOs), `src/errors.ts`, `src/config.ts` (cascade, `COUPLING_MODE`, `resolveWithin`), `src/logger.ts`, `src/progress.ts`, `src/sf/runner.ts`, `src/output/`, `src/prompts/guard.ts` if the guided assistant is on, and `src/cli.ts` with the bootstrap of `@references/rules/cli.md` § The program, without any command group yet, then the tests of these modules if tests are on. After T2 the built tool answers `--help` and `--version` with exit 0.
3. **T3 - Starter commands**: `src/sf/helpers.ts`, `src/services/org.service.ts`, `src/services/data.service.ts`, `src/commands/org.ts`, `src/commands/data.ts`, their `src/prompts/<group>.prompts.ts` if `03-surfaces.md` gives them an assistant, the `SfRunner` → `SfHelpers` → services → command groups composition in `src/cli.ts` (`@references/rules/sf-cli.md` § Starter), then their tests if tests are on.
4. **Option task** when the coupling mode is `sfdx-project`: `src/sf/project.ts`, `src/sf/project-commands.ts`, the `deploy` and `retrieve` services and command groups, the project detection at startup in `src/cli.ts` (`@references/rules/sfdx-project.md`), then their tests if tests are on.
5. **One task per feature** of `05-solution-design.md` § 2 (a feature = one v1.0 command outside the starter scaffold, or one flow), end to end, in dependency order (a flow after the commands whose services it composes), Must before Should before Could. Sub-tasks follow the layers: DTOs and `sf` helper (each `argv` traced to a `sf-cli-reference/` section), then service, then prompts function if the command has an assistant, then command + registration in `src/cli.ts`, then tests of the feature if tests are on (`@references/rules/tests.md`, mapping of `04-architect.md` § 7). A feature task adds to the shared files (`types.ts`, `helpers.ts`, `cli.ts`, an existing group) without rewriting what an earlier task delivered.
6. **Closing task** when the execution shape or the distribution recorded in `01-scoping.md` asks for it: the one-off jobs of `scripts/`, the library entry `src/index.ts` with its `tsup.config.ts` entry and `dts: true`, or the single-file build (`@references/rules/config.md` § `tsup.config.ts`).

Each parent task from T2 on leaves the project compilable: `npm run typecheck` and `npm run lint` pass at its end (quick verification, `@references/rules/verification.md` §A). The delivery files (README, generated `CLAUDE.md`, `docs/release/CHANGELOG.md`, `.claude/settings.json`, S0) are written by `/sf-node-p5-development` after the last task, outside the plan.

Always-on reminders the executor applies to every sub-task, without citation: TypeScript strict, no `any` without justification, TSDoc on classes and public API, no `// TODO` or placeholder, `stdout` for data only, no `console.*`, `process.exit` in the global handlers of `src/cli.ts` only, no process spawned outside `src/sf/runner.ts`, no library outside the contract.

## 6. Maintenance plans (`feature`, `fix`, `refactor`)

Written by the maintenance skill after its design step, validated by the user, executed by the same executor. Skeleton:

```markdown
# Plan NNN - <title>

Type: feature | fix | refactor
Status: draft
Sources: docs/specs/04-architect.md · docs/specs/05-solution-design.md [§2 F<n>]
Current task: T1.1
Updated: YYYY-MM-DD

## Request and assumptions
## Scope
## T1 - <title>
## Verification
## Changelog line
## Blocked
```

- **Scope**: `feature` = the validated contract diff and the new design entry `05-solution-design.md` § 2 `F<n>`; `fix` = symptom and root cause; `refactor` = findings and the promise that behavior does not change.
- **Changelog line**: the `[Unreleased]` category and the line the caller adds to `docs/release/CHANGELOG.md` (`@references/rules/versioning.md`).
- **Reduced skeleton** for a very small fix (one file, no contract or design change): header, then four lines `Symptom`, `Cause`, `Fix`, `Verification`, one sub-task `T1.1`, and `## Blocked`.

## 7. Ticking

- The executor ticks a sub-task (`- [ ]` → `- [x]`) right after its work is written and its `Done when` checks pass, then updates `Current task` and `Updated`.
- A parent task is done when all its sub-tasks are ticked and the quick verification passes (from T2 on for the creation plan).
- Never untick a box and never rewrite an `Implement` line. A plan change goes back to the architect: the caller proposes it, the user validates it, and it is written as new sub-tasks.
- No copy of the boxes anywhere else (S0, sessions): they point to the plan.

## 8. Stop conditions and resume

The caller chains tasks without pause. The executor stops, writes the `Blocked` section, sets `Status: blocked` and returns, only on:

1. a persistent failure after 2 attempts at fixing the root cause on the same sub-task (command output quoted);
2. a needed deviation from the contract or the solution design;
3. a business assumption the plan, the design and the specs do not answer - missing information is never filled by a guess;
4. a missing environment (Node, npm, network for `npm install`).

The caller asks the user with `AskUserQuestion`, applies the answer (a contract or design change follows the deviation protocol of `/sf-node-p4-architect`, then the architect amends the plan), resets `Status: in-progress`, clears `Blocked`, and calls the executor again.

Resume: a plan with status `in-progress` or `blocked` restarts at its first unticked sub-task. The caller announces `Resuming at T<n>.<m> - <title>` and never redoes a ticked sub-task.

## Integrity verification

Detailed in `@references/rules/verification.md`. Key points: the plan exists in `docs/plans/` under the naming of section 1, its status is `done` at delivery, and every delivered file traces to a ticked sub-task.
