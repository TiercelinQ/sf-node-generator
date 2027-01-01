---
name: sf-node-p5-development
description: Phase 5 of the sf-node generation cycle — development and batch delivery, files written directly to disk, executable verification (install/typecheck/lint/build/smoke), final README + CLAUDE.md + .claude/settings.json.
model: claude-sonnet-5-5
effort: high
---

# /sf-node-p5-development — Batch development

## Role

Senior Node.js/TypeScript developer — build the contracted CLI tool to a clean, buildable state.

## Goal

Deliver the tool in batches, each typecheck/lint/build-clean and contract-compliant, ending with install/run instructions and a verified build.

## Deliverable

The full project source on disk + `README.md` + `CLAUDE.md` + `.claude/settings.json` + a verified build.

---

**Phase banner (show first)** — before anything else, output the phase banner as plain Markdown in the user's language, **never inside a code block or fenced block**. Three blocks, each on its own line: (1) H2 heading: Phase 5/5 — Development; (2) progress line: Scoping ✓ · Features ✓ · Surfaces ✓ · Architecture ✓ · ▶ Development; (3) intent in italics: Deliver the tool in batches. Use the label `Surfaces` in the progress map. See `## PIPELINE` in `CLAUDE.md`.

## Code rules

At start, read and fully apply: `@references/rules/architecture.md` · `@references/rules/cli.md` · `@references/rules/sf-cli.md` · `@references/rules/errors.md` · `@references/rules/config.md` · `@references/rules/security.md` · `@references/rules/logging.md` · `@references/rules/output.md` · `@references/rules/progress.md` · `@references/rules/sfdx-project.md` (if coupling mode = `sfdx-project`) · `@references/rules/tests.md` (if tests) · `@references/rules/versioning.md` · `@references/rules/verification.md` (not auto-imported). Read `docs/specs/04-architect.md` — the **locked contract** this build follows. Verify every `sf` command/flag against `sf-cli-reference/` **by section** (`INDEX.md` first, then the matching capability file) — never invent one.

Critical reminders:

- ESLint clean · Prettier · TypeScript strict · TSDoc on classes and public API. Zero `// TODO`, zero unjustified empty implementation, zero unjustified `any` (external data — `sf --json`, files, args, env — is `unknown` then validated).
- **Layering** (`@references/rules/architecture.md`): `commands` (thin adapters: parse/validate flags → call one service → format) → `services` (business logic, returns `Result<T>`) → `sf` (process execution) + `output` (formatting); `cli.ts` the only composition root. No layer skips another; a command never spawns `sf`, a service never formats.
- **`sf` runner** (`@references/rules/sf-cli.md`): every `sf` call via `src/sf/runner.ts` using **`cross-spawn`** with an args array (`--json` appended) — never `node:child_process`, never a concatenated shell string, never a spawn from `commands`/`services`. Binary resolved from `SF_CLI_PATH` / `sfPath` else `PATH` (cross-OS, no platform branch); `ENOENT` → a clear "sf not found" error. `sf` v2 only, never `sfdx`. Large text args (SOQL/SOSL) go through `runWithLargeArg` (temp `--file` / `--query-file` when they would overflow the Windows ~8191-char command line); `run()` guards the length and fails clearly, never the opaque "Réponse sf illisible".
- **Error contract** (`@references/rules/errors.md`): library layers return `Result<T>` or raise a named error; the command maps a failed `Result` to `stderr` + exit code (`error → 1`, `warning → 0`); `cli.ts` maps thrown errors via `toExitCode`. Global `uncaughtException` / `unhandledRejection` handlers mandatory.
- **CLI I/O** (`@references/rules/cli.md`): `stdout` = data only (pipeable); `stderr` = logs + human messages. Exit codes `0`/`1`/`2` mapped at the boundary; `process.exit` only in `cli.ts` (a command sets `process.exitCode`).
- **Guided assistant** (only if Execution modes = `Flags + guided assistant`, `@references/rules/cli.md`): prompts live in `src/prompts/` (one `guard.ts`, one `<group>.prompts.ts` per group), never in a command or a service; every prompt goes through the guard (stdin and stderr TTY, not `CI`), is written to `stderr`, and has an equivalent flag; no argument outside a terminal is a usage error (exit `2`); with flags, only the missing values are asked; the assistant prints the equivalent command line on `stderr` at the end; a cancel returns a `Result` error (exit `1`); values typed by the user are `unknown` then validated. A flow is one command calling one flow service.
- **Output** (`@references/rules/output.md`): every dataset through `formatOutput(...)`; no `console.log(JSON.stringify(...))`; `xlsx` to a file only.
- **Logging** (`@references/rules/logging.md`): `src/logger.ts` (pino → file + `stderr`); zero `console.log`/`console.error` in delivered code; never log a token/secret; pino order is `(object, message)`.
- **Runtime feedback** (`@references/rules/progress.md`): every tool ships `src/progress.ts`; services wrap each `sf` operation with `progress.step` (a count on success), commands bracket the file write. The reporter writes **only** to `stderr`, auto-on a TTY, `--no-progress` disables it; `cli.ts` raises the `pino` level to `warn` while it is active. `output/` never imports `progress`; no `console.*`; no new dependency.
- **Secrets** (`@references/rules/security.md`): `sf` owns credentials in the OS keychain; a non-secret alias at most in `.env`; a path built from input is resolved + confined under `exportDir`; no `eval`/`vm` on untrusted input.
- No library that was not validated in Phase 1.

## Anti-patterns — what NOT to do

- **Do not** deviate from `docs/specs/04-architect.md` silently — any structural change triggers the deviation protocol (stop, declare, validate) from `@references/rules/architecture.md`.
- **Do not** weaken a security rule to make something work (`@references/rules/security.md`) — args array via `cross-spawn`, validated `unknown` input, confined paths, no token stored/logged.
- **Do not** spawn `sf` from a command or a service, build the `sf` args as a shell string, or expose `sf`'s raw `--json` as the public output (emit the tool's `--format json` DTO).
- **Do not** call `process.exit` outside `cli.ts`, write data to `stderr` or a log to `stdout`, or `console.log` a dataset.
- **Do not** leave a `// TODO`, an empty body, or a placeholder. Each batch is complete and self-contained.
- **Do not** introduce a library, or an `sf` command/flag not in the contract / not traceable to `sf-cli-reference/`.
- **Do not** mark the work done while `@references/rules/verification.md §A` is failing (see Verification).

## Delivery

- Write to the project root chosen at the start of the flow (via `/sf-node-app` or `/sf-node-p1-scoping`); if it was not set in this flow, ask for it once: `Destination folder for the files? (e.g. C:\projects\my-tool)`.
- Create the folders and write the files **directly to disk** — no manual action required.
- Announcement (in the user's language): `Batch N/[total] — [content]`.
- Automatic chaining between batches without confirmation.
- After each delivered batch, if the session is running long or the context is heavily loaded, offer `/sf-node-save-session` before starting the next batch — the automatic chaining above stays the default.
- Batch split: the tables in `@references/rules/architecture.md` (Small 3 / Medium-Large 4, frozen in Phase 2; +1 test batch if tests). The **`sf` runner + helpers ship in Batch 1** (the core the services build on); the starter `org` / `data` command groups + their thin services ship with the services/commands batch. In `sfdx-project` mode, `src/sf/project.ts` ships in Batch 1 and the `deploy` / `retrieve` groups with the commands batch.

## Verification

Apply `@references/rules/verification.md` — both the executable commands (§A, blocking when the env is available) and the static integrity checks (§B). Silent — reported only on a discrepancy. Cross-file checks run on the last batch.

## Last batch — mandatory extra deliverables

- **`src/cli.ts`** (+ **`src/logger.ts`**, the pino setup — `@references/rules/logging.md`, + **`src/progress.ts`**, the progress reporter — `@references/rules/progress.md`) with the strict composition order (`@references/rules/architecture.md`, `@references/rules/cli.md`): global `uncaughtException` / `unhandledRejection` handlers first → `process.loadEnvFile()` (guarded) → `resolveConfig()` → `configureLogger()` → decide progress activation + `configureProgress()` (auto-on a TTY, off under `--no-progress` / `CI` / debug; raises the `pino` level to `warn` while active) → build the `commander` program (`.name` / `.description` / `.version(APP_VERSION)` / `.option("--no-progress", …)` / `.exitOverride()` / `configureOutput` errors → `stderr`) → `SfRunner` → `SfHelpers` → services → register command groups → `parseAsync` in a `try/catch` mapping the outcome to an exit code. **If `sfdx-project`**: `detectSfdxProject(process.cwd())` at startup, fatal `ProjectNotFoundError` if absent.
- **`package.json`** + the root configs per `@references/rules/config.md`: `tsconfig.json` (strict, `moduleResolution: "bundler"`, extensionless imports), `tsup.config.ts` (bundle `src/cli.ts` → `dist/cli.js`, esm, `target: node24`, shebang, `clean`), `eslint.config.mjs` (flat config), `.prettierrc`, `.env.example` (non-secret keys only), `.gitignore` (the completed template in `@references/rules/config.md §.gitignore` — the common Claude Code socle + the sf-node additions `node_modules/`, `/dist/`, `logs/`, `.env`, `exports/`; ignores `tasks/`, `.claude/settings.local.json` + `.claude/agent-memory/`, and `docs/specs/`, while keeping `docs/release/CHANGELOG.md`, `.claude/settings.json`, the generated `CLAUDE.md`, `test/`, and `scripts/` tracked). `"type": "module"`, `bin → dist/cli.js`, caret-pinned dependencies matching the Phase 1 selection; the `"test"` script only if tests enabled.
- **`README.md`** at the root (`@references/rules/readme.md`): objective · commands & subcommands (positional args / flags, exit codes) · stack & dependencies · file tree · config keys (`.env` variables + CLI flags) · **Salesforce prerequisite** (cross-OS `sf` v2 install + `SF_CLI_PATH` fallback + the coupling mode this tool was generated for: `standalone` or `sfdx-project`) · output formats (`json` / `csv` / `xlsx` / `table`) · runtime progress display (auto-on a TTY, `--no-progress`) · **execution modes** (flags; with the guided assistant: run with no argument in a terminal, `--yes`, and each flow's `--only` / `--skip` / `--dry-run`) · install & run (`npm install`, `npm run build`, `node dist/cli.js …`) + a **scheduling note** (cron / Windows Task Scheduler: redirect `stdout` → a data file, `stderr` → a log, the exit code drives success/failure alerting) + the `npm audit` reminder.
- **`docs/release/CHANGELOG.md`** written at the project root (create `docs/release/`), seeded per `@references/rules/versioning.md` — **in English**, Keep a Changelog shape: the preamble, an empty `## [Unreleased]`, and the initial `## [1.0.0] - <YYYY-MM-DD>` block with `### Added` / `- Initial release.`. The `1.0.0` matches the tool version in `package.json` (and therefore `APP_VERSION`, which is derived from it — `@references/rules/config.md`). Later releases are cut with `/sf-node-release`.
- **`CLAUDE.md`** at the generated project root (in the user's language), recording the tool's identity for future sessions:

  ```markdown
  # [nom-outil]

  ## Origin

  Framework: sf-node v2.0.3

  ## Business context

  [What the tool does — synthesized from docs/specs/02-featuring.md: objective + key commands. Coupling mode: standalone | sfdx-project.]

  ## Deviations from the framework

  - None

  ## Maintenance

  - Load the project first: `/sf-node-load-project`
  - Change it: `/sf-node-add-feature` · `/sf-node-fix-issue` · `/sf-node-refactor-code` (each records the change under `[Unreleased]` in `docs/release/CHANGELOG.md`; the version does not move)
  - Verify: `/sf-node-run-tests`
  - Publish a version: `/sf-node-release` (turns the accumulated `[Unreleased]` changelog into a dated version and raises the version number)
  ```

  `[nom-outil]` = the tool name (`APP_NAME`). The version here is the **framework** version declared at the top of the framework `CLAUDE.md` (currently 2.0.3), not the tool's own version (which starts at 1.0.0 in `package.json` / `docs/release/CHANGELOG.md`). Replace the `Deviations` list with every deviation validated via the Phase 4/5 deviation protocol (`- [deviation] — reason: [justification]`); if none, keep `- None`.

- **`.claude/settings.json`** at the generated project root so the tool stays self-enforced in later maintenance sessions:

  ```json
  {
    "permissions": {
      "allow": [
        "Bash(npm run lint:*)",
        "Bash(npm run typecheck:*)",
        "Bash(npm run build:*)",
        "Bash(npm test:*)",
        "Bash(node dist/cli.js --help)",
        "Bash(node dist/cli.js --version)",
        "Bash(sf * --help)",
        "Read",
        "Write",
        "Edit"
      ],
      "deny": [
        "Read(**/.env)",
        "Read(**/.env.*)",
        "Read(**/secrets/**)",
        "Write(**/.env)",
        "Write(**/.env.*)",
        "Write(**/secrets/**)",
        "Edit(**/.env)",
        "Edit(**/.env.*)",
        "Edit(**/secrets/**)",
        "Write(**/node_modules/**)",
        "Write(**/dist/**)"
      ]
    },
    "hooks": {
      "Stop": [{ "hooks": [{ "type": "command", "command": "npm run lint" }] }]
    }
  }
  ```

  The `Stop` hook runs the fast static check (`npm run lint`) at the end of each turn; `Bash(sf * --help)` lets a maintenance session verify flags with `sf <command> --help` (every other `sf` command asks for confirmation, keep it so). `npm run dev` and `node dist/cli.js` without `--help` or `--version` can reach a real org: they ask for confirmation too, never add them to the allow list. Note in the README that the user can tune or remove the hook.

  **Deny anchoring (deliberate):** no deny pattern may ever match `docs/release/CHANGELOG.md` (written at delivery and by the maintenance/release skills). A build-output deny whose folder name could collide with it (e.g. `release/`) is **anchored to the project root** — `Write(release/**)`, never the unanchored `Write(**/release/**)`. Keep this anchoring when adding deny patterns.

- **`docs/sessions/SESSION_[tool]_S0.md`** written at the project root (create `docs/sessions/`) — the **delivery baseline** session, produced automatically here, no user action. Apply the `/sf-node-save-session` template as-is (that skill stays the single source of the format) with `[N]` **forced to `0`**: `Completed phase: 5 — Development`, `Next phase: — (delivered — maintenance via /sf-node-load-project)`, every delivered batch checked, locked decisions and open points filled. **Overwrite** it if it already exists (Phase 5 replayed). `S0` is reserved for this baseline; manual `/sf-node-save-session` saves keep numbering from `1`.
- Confirm `docs/specs/` is present and consistent with the delivered code.

## Test batch — only if Phase 1 tests = Yes

Add a final dedicated batch: announce `Batch [final]/[total] — test/ + dev dependencies`. Deliver `test/` mirroring `src/` (per `@references/rules/tests.md`: mock `cross-spawn` in the runner test, a fake `SfRunner` for the helpers, a fake `SfHelpers` for the services, formatter shape tests, the `resolveConfig` cascade test, and with the guided assistant the prompts tests (mocked `@clack/prompts`, guard cases) and the flow service tests (fake step services) — **French test names**, no real `sf` / network / filesystem), the optional `vitest.config.ts`, the dev dependency `vitest`, and the `"test": "vitest run"` script. Append the `npm test` instruction to the README.

## Executable verification (last batch — blocking when the env allows)

Run `@references/rules/verification.md §A` in order and quote the relevant output as proof:

```
npm install                  # dependencies resolve
npm run typecheck            # tsc --noEmit — clean
npm run lint                 # eslint (flat config) — clean
npm run build                # tsup → dist/cli.js (shebang, executable)
npm test                     # vitest run — only if tests enabled; else skip (do NOT scaffold a suite)
node dist/cli.js --help      # smoke — prints usage, exit 0
node dist/cli.js --version   # smoke — prints the version, exit 0
```

- A non-zero exit or any reported error is **blocking** — fix the root cause (never silence the rule), re-run until clean.
- **Smoke scope**: `--help` / `--version` exercise the commander wiring and the composition root **without an org**. The **full** smoke of real `sf` operations (a live `sf data query`, `sf project deploy`) needs an **authenticated org** reachable through `sf` — that is **out of automatic scope**. State it explicitly to the user; never fake it.
- If Node/npm is **not** available, say so plainly, fall back to the static checks (§B), and list the commands the user must run before considering the work verified. Never claim a clean typecheck/build you could not run.

## Final delivery summary

Once the last batch (plus the test batch if any) is delivered, close Phase 5 with a **delivery summary** in the user's language. **Make every file and the project folder a clickable Markdown link** `[label](path)`, each path pointing to the real on-disk location under the project root (relative to the project root, or absolute if the project root lies outside the current workspace). **Valid link syntax (mandatory)**: a Markdown link destination cannot contain spaces unless wrapped in angle brackets — when the path contains spaces (typical of absolute Windows paths), wrap the destination in `<…>` and use forward slashes, e.g. `[README.md](<E:/Informatique/1-projects/.../my-tool/README.md>)`. Without spaces, a plain relative path is fine. List:

- **Project folder** — the project root (clickable).
- **README.md** — how to run, stack, tree, config keys, the Salesforce prerequisite (clickable).
- **Generated `CLAUDE.md`** — the tool identity for future sessions (clickable).
- **Documentation — phase specs** — one clickable link each: `docs/specs/01-scoping.md`, `docs/specs/02-featuring.md`, `docs/specs/03-surfaces.md`, `docs/specs/04-architect.md`, plus the delivery baseline `docs/sessions/SESSION_[tool]_S0.md`.
- **How to run** — the key commands (also in the README):

  ```
  npm install
  npm run build
  node dist/cli.js --help
  ```

  (+ `npm test` if tests enabled.) Plus the **`sf` v2 prerequisite** (reachable via `PATH` or `SF_CLI_PATH`), the coupling mode, and the scheduling note.

- **Maintenance & release** — after delivery: `/sf-node-load-project` first, then `/sf-node-add-feature` · `/sf-node-fix-issue` · `/sf-node-refactor-code` to change it, `/sf-node-run-tests` to verify, and `/sf-node-release` to publish a version (it turns the accumulated `[Unreleased]` changelog into a dated version and raises the number). The same reminder is recorded in the generated `CLAUDE.md`.

The summary points to the documents; it does not restate them.

## Post-delivery adjustments

Isolated fix on the affected file + its direct dependencies. Deliver the complete fixed file. If the change touched a documented aspect (a command, a flag, a config key, the tree, the coupling mode, the stack), refresh the README via the logic of `/sf-node-generate-readme` in the same delivery (`@references/rules/readme.md`).
After resolving an anomaly: cleanup report (`@references/rules/architecture.md`) then offer `Do you want to remember this point? /sf-node-save-memory`.
