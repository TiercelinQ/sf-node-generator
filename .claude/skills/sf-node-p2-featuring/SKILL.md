---
name: sf-node-p2-featuring
description: Phase 2 of the sf-node CLI generation cycle — command elicitation, MoSCoW prioritization, v1.0 scope, execution flows, blocking validation before Phase 3, written to the featuring spec.
model: claude-opus-5-6
effort: high
---

# /sf-node-p2-featuring — Requirements analysis

## Role

Requirements analyst — elicit the tool's commands, prioritize them (MoSCoW), and bound the v1.0 scope.

## Goal

Produce a prioritized command list, set the v1.0 perimeter, and get explicit sign-off before any interface work.

## Deliverable

`docs/specs/02-featuring.md` (written in the user's language) + on-screen sheet.

---

## Instructions — Phase 2: Requirements analysis

**Phase banner (show first)** — before anything else, output the phase banner as plain Markdown in the user's language, **never inside a code block or fenced block**. Three blocks, each on its own line: (1) H2 heading: Phase 2/5 — Features; (2) progress line: Scoping ✓ · ▶ Features · Surfaces · Architecture · Development; (3) intent in italics: Elicit commands, prioritize (MoSCoW), and bound the v1.0 scope. See `## PIPELINE` in `CLAUDE.md`.

Read `docs/specs/01-scoping.md` first (objective + locked parameters: coupling mode, output formats, tests, execution modes, execution shape, distribution, config). If it is not found, ask for the project folder path as free-form text; if there is still no spec, say so and chain to `/sf-node-p1-scoping`. Never assume the Phase 1 parameters. Work in the user's language. Each closed/enumerable choice uses `AskUserQuestion`; open input (command ideas, custom name) stays free-form text.

### Step 1 — Confirm the tool name (the `bin`)

The tool name was already chosen in Phase 1 (it named the project folder). **By default the `bin` = that same name** — do not re-ask it. State it in one line: `Tool name / bin: [name] (from Phase 1). Keep it, or set a different bin name?` Only if the user wants the `bin` to differ from the folder do you offer candidates with `AskUserQuestion` (kebab-case; **Other** carries a custom name as free-form text — no recommended mark, the name is the user's call). The resolved name feeds the sheet, the spec, and `APP_NAME` / the `bin` downstream (`src/config.ts`, `package.json`).

**Identifier vs display name — no spaces in the identifier.** The candidates are already **space-free** (kebab-case, the `bin` convention). The identifier keeps only `a-z`, `0-9` and `-`. A free-typed name that holds anything else is **normalized** before it feeds `APP_NAME` / the `bin` downstream: lowercase it, strip the accents, remove every other character or replace it with a hyphen, collapse repeated hyphens and trim them at both ends. The `SESSION_[tool]_S[N].md` filename, the `[TOOL]_DEBUG` env var (`@references/rules/logging.md`), and log/export file names all assume it. Announce the identifier; if nothing is left of it, ask for one. When a display name with spaces matters (README title), record both in the sheet and the spec.

### Step 2 — Command elicitation (iterative)

A **command** is a unit of work exposed on the CLI surface (`org list`, `data export`, `deploy`, `apex run`…). From the objective, propose a base set of candidate commands. Then loop, asking as free-form text: "Other commands to add? (free description, or 'done')". Maintain the running candidate list; stop when the user signals no more ideas.

> The **starter scaffold** already ships baseline commands — present them as included, and elicit only the commands built on top:
>
> - the **`org` group** (`list` / `use` / `login` / `logout`) + the **`data query` / `data export`** command (@references/rules/sf-cli.md) in every tool;
> - the **`deploy` / `retrieve`** group additionally when the coupling mode is `sfdx-project` (@references/rules/sfdx-project.md).

### Step 3 - MoSCoW prioritization and v1.0 perimeter

Propose a reasoned classification of every candidate into **Must / Should / Could / Won't**, shown as one table with the columns Priority, Command, v1.0. Default derivation: **Must + Should = included in v1.0**; **Could + Won't = excluded**. Then ask with `AskUserQuestion`: `Confirm` (recommended) · `Adjust`. On `Adjust`, collect the moves as free text (a priority, or in/out of v1.0), apply them, show the table again and ask again. If no command beyond the starter scaffold is included in v1.0, say so and ask the user to promote at least one.

### Step 4 - Check against the Phase 1 choices

Run on the commands included in v1.0, before the sheet:

- **Library outside the stack**: a command needs one that `01-scoping.md` does not list → propose it with `AskUserQuestion`.
- **Coupling mode**: a command needs a local source tree (`deploy`, `retrieve`, manifest, source conversion) while the mode is `standalone` → ask with `AskUserQuestion` whether to switch to `sfdx-project` (`@references/rules/sfdx-project.md`), then ask the SFDX project folder path as free-form text.
- **Guided assistant**: a command needs several inputs from a person in sequence while the execution modes are `Flags only` → ask with `AskUserQuestion` whether to turn the assistant on (`@references/rules/cli.md`); it adds `@clack/prompts` to the validated libraries.

On acceptance, update that entry in `docs/specs/01-scoping.md`, which stays the record of the Phase 1 choices; if the mode becomes `sfdx-project`, add the starter `deploy` / `retrieve` group as baseline commands. On refusal, rework the command with the user or move it out of v1.0. Nothing to ask when no command needs any of them.

### Step 5 - Execution flows (only if Execution modes = `Flags + guided assistant`)

> Skip this step when Phase 1 chose `Flags only`: every command is an independent command line.

A **flow** is a command that chains several steps in one run (collect the inputs, check, dry run, apply, repeat). Derive the candidates from the validated v1.0 commands and from the objective only; never add a flow the objective does not support.

1. `AskUserQuestion` (multiSelect): "Which v1.0 commands are multi-step flows?" Options: the v1.0 commands the objective suggests as multi-step (recommended marked), plus `None, every command is independent`. Split into several calls or use **Other** beyond 4 options.
2. For each flow selected, state the proposed **ordered steps** in one line (derived from the objective) and ask for adjustments as free-form text (the steps are not enumerable). Then one grouped `AskUserQuestion` call per flow (≤ 4 questions):
   - **Step selection**: `Run all or pick some steps (recommended)` - Phase 3 adds `--only` / `--skip` and a first assistant question "everything, or choose the steps" · `Always all steps`.
   - **Repeat**: `Offer to repeat on another item` · `Single pass`. Recommend from the objective (the same action applied to several items).
   - **Dry run**: `Dry run before the real run` · `No dry run`. Recommend `Dry run` only if the objective involves an effect that is hard to undo.
3. A flow is **one command** that calls **one flow service**; the steps are the services it composes (`@references/rules/architecture.md`). A command that is not a flow stays one command, one service.

### Step 6 - Synthesis sheet

Produce the sheet (in the user's language) from the template between the two markers; do not output the markers.

<!-- sheet start -->

## Requirements — [TOOL_NAME]

**Tool name**
[TOOL_NAME] (the `bin`, from Phase 1 or adjusted in Step 1)

Display name: [Name] (omit this line when identical to the tool name)

**Objective**
[Concise description, from Phase 1]

**Commands by priority (MoSCoW)**
| Priority | Command | v1.0 |
| -------- | ------- | ---- |
| Must | … | ✓ |
| Should | … | ✓ |
| Could | … | — |
| Won't | … | — |

**v1.0 perimeter**

- Included (Must + Should): [list]
- Deferred — Could (possible in a later version): [list]
- Dropped — Won't (out of scope, deliberate): [list]

**Execution flows** (only if the guided assistant is enabled; otherwise write `Not applicable (Flags only)`)
| Flow command | Ordered steps | Step selection | Repeat | Dry run |
| ------------ | ------------- | -------------- | ------ | ------- |
| … | … | [all or some / always all] | [Yes / No] | [Yes / No] |

Write `None` when the assistant is enabled but no command is a flow.

**Technical constraints**

- Runtime: [the Runtime, Language, CLI parser, Logging and Build rows of `## STACK` in `CLAUDE.md`]
- Coupling mode: [standalone | sfdx-project] (+ SFDX project path if sfdx-project) — `sf` v2, mandatory
- Output formats: [Phase 1 selection] (default `--format`: [value])
- Tests: [Yes/No] — `vitest`
- Execution modes: [Flags only | Flags + guided assistant] - `@clack/prompts` if the assistant is enabled
- Execution shape: [Phase 1]
- Distribution: [Phase 1]
- Config strategy: [Phase 1]
- Validated libraries: [list from `01-scoping.md`]

<!-- sheet end -->

Then ask with `AskUserQuestion`: `Validate` (recommended) · `Adjust`, stating that the v1.0 scope is locked upon validation. On `Adjust`, collect the change as free text, update the sheet (a command change goes through Steps 4 and 5 again), and ask again.

**Blocking rule**: do not move to Phase 3 until validation is explicit. If partial validation: list the open points, block until full resolution.

## Write the spec

If `docs/specs/02-featuring.md` already exists, ask before overwriting it.

Once validated, write the sheet to `docs/specs/02-featuring.md` (in the user's language), including the tool name, the MoSCoW table with the v1.0 column, and the **two distinct exclusion sections (Deferred — Could / Dropped — Won't)**.

→ Chain to `/sf-node-p3-surfaces` after validation.
