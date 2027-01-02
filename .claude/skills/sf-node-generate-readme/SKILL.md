---
name: sf-node-generate-readme
description: Analyze the specs and source of an existing sf-node CLI project and generate its README.md (objective, commands, stack, tree, config keys, Salesforce prerequisite, output formats, install & run). Invoke from the target project root.
model: claude-sonnet-5-6
effort: low
---

# /sf-node-generate-readme — Generate the README.md

## Role

Technical writer — produce an accurate tool README from specs + code.

## Goal

Write a README that reflects what was actually built.

## Deliverable

`README.md` at the project root (full regeneration — the README is derived, hand edits are not preserved).

## Questions and replies

- Ask only the questions and validations that this skill, or a rule it applies, calls for. For any other unclear detail, choose the most sensible option, keep going and say what you chose: here this wins over the "ask if uncertain" lines of `CLAUDE.md` (REASONING). Otherwise, stop to ask only before a step that is risky or hard to undo and that the user has not approved.
- The short confirmations and the lists asked for in `CLAUDE.md` (COMMUNICATION) are a default, not a limit: use full sentences to explain a choice, a risk, a failure or what a question changes.

---

Prerequisite: invoked from the target project root. Follows @references/rules/readme.md.

Use the native Claude Code tools (no shell — Windows-compatible):

1. **Sources, in priority**: `docs/specs/*` (especially `04-architect.md` — the contract) for the intended structure, then the real code:
   - List source files via `Glob` `src/**/*` (exclude `node_modules/`, `dist/`).
   - Read `package.json`, `src/cli.ts` (registered commands + exit-code mapping), `src/commands/` (subcommands, args/flags), `src/services/`, `src/sf/` (coupling mode + helpers), `src/output/` (wired formats), `src/prompts/` (if present: the guided assistant, one question table per command group, and the flow services in `src/services/`), `src/config.ts` + `.env.example` (config keys).
   - Detect the coupling mode: `sfdx-project` if `src/sf/project.ts` + a root `sfdx-project.json`, else `standalone`.
   - Detect `test/` via `Glob` `test/**/*.test.*`.
   - When specs and code disagree, the code is what shipped — describe the code and note the divergence.
2. Generate `README.md` at the root via `Write`. Write the README in English (public-facing document) — see `@references/rules/readme.md`. The template sets the sections and their order, not their length: give each one the detail its reader needs, leave out a section that has no content in this project, and never copy the bracketed text or the HTML comments as they are, they are instructions:

```markdown
# [TOOL_NAME] — v[VERSION]

## Objective

[Inferred from docs/specs, config.ts and the structure: what it does, for whom, and the problem it solves]

## Commands

[Per command group → subcommand: purpose · args / flags · exit codes (0 success · 1 runtime · 2 usage/validation). Inferred from src/commands/ + src/cli.ts]

## Stack & dependencies

- OS: cross-OS (Windows-first) · Runtime: Node.js 24 LTS+ · ESM · TypeScript strict · CLI parser: commander
- Salesforce CLI: sf v2 (mandatory) · Coupling mode: [standalone | sfdx-project]
- Logging: pino (file + stderr) · Output: [json · csv · xlsx · table — inferred from src/output/]
- Tests: [Yes (Vitest) | No — inferred from the presence of test/]
- Runtime dependencies: [inferred from package.json]

## File tree

[Actual src/ tree with the role of each file — cli.ts · services/ · sf/ · commands/ · prompts/ (if present) · output/ · shared config/logger/types/errors]

## Configuration

[Config keys resolved through the cascade defaults < .env < CLI flags: the .env variables (.env.example) and the CLI flags that override them. Non-secret only — secrets stay in the sf OS keychain.]

## Salesforce prerequisite

The `sf` v2 CLI is **required** — coupling is mandatory. Install it and make it reachable: on the PATH, or point the tool at the binary via the `SF_CLI_PATH` environment variable (`sfPath` config). Cross-OS install via the official standalone installer (ships its own Node, avoids the npm `.cmd` shim) — Windows / macOS / Linux. Coupling mode: **[standalone | sfdx-project]** — standalone: any org authenticated through `sf`; sfdx-project: run from inside an SFDX project folder (`sfdx-project.json` read, `.forceignore` respected). The tool never handles OAuth tokens — `sf` owns the auth flow and the OS keychain.

## Output formats

Emitted formats: [json · csv · xlsx · table]. xlsx is written to a file only. stdout carries data (pipeable); stderr carries logs and human messages.

## Execution modes

[Flags mode: one command with its arguments, or several command lines one after the other (scripts, cron, CI). Only if `src/prompts/` exists, add the guided assistant: run the tool with no argument in a terminal, or a command with some values missing, and answer the questions; `--yes` skips the confirmations; each flow also takes `--only` / `--skip` (and `--dry-run` when it has a dry-run step); the assistant prints the equivalent command line at the end. Outside a terminal no question is ever asked and a missing required value exits with code 2. Inferred from src/prompts/ + src/commands/.]

## Install & run

npm install
npm run build # tsup — produces dist/cli.js
node dist/cli.js --help # usage
node dist/cli.js <command> [flags]

Scheduling (unattended runs): Windows Task Scheduler or cron — invoke `node dist/cli.js <command>` with the required flags (the guided assistant never runs outside a terminal); data on stdout, logs on stderr.

## Tests

[Section included only if test/ detected]
npm test
```

3. Write the file via `Write` (never `cat`/heredoc — Windows-incompatible).
4. If a fact is undeterminable from specs + code: ask with `AskUserQuestion` (clickable options) before writing only when the README would be wrong without it. Otherwise write what the code shows, leave the fact out and say so.

Confirm with: `README.md generated at the project root.`, then, if any, the sections left out, the facts not found and the divergences between specs and code.
