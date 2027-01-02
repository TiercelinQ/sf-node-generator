# Official standards - sf-node CLI tool (INDEX)

> Catalog of official standards for the generated CLI tool, each entry taken from the official documentation of its technology. Cited by plan sub-tasks next to the rules (`@references/rules/plan.md` § 4) and read **by entry, never whole**: read this file first, then only the entry a plan cites.
> The rules win. The rules are the generator's decisions; an entry gives the official origin of a practice. When an entry says `Rule:`, apply that rule section. A recommendation that contradicts a rule is not in this catalog.
> Checked on 2027-01-02 against: TypeScript docs (the tsconfig reference describes 7.1, stack `^6`) · Node.js API docs v24.24.0 (stack Node 24+). Salesforce CLI: no entry, developer.salesforce.com refuses automated reading (HTTP 403 on 2027-01-02); commands and flags come from `sf-cli-reference/INDEX.md`. Version and freshness live here only; re-check after 3 months (`[vérif]` convention).

## Entry format

Each entry is a `### <ID> - <title>` heading, the standard in 1 to 3 sentences, then:

- `Source:` the official page (with its section anchor when there is one);
- `[vérif AAAA-MM-JJ]` the date the entry was checked on that page;
- `Rule:` (optional) the rule section that already covers it and wins.

IDs are stable and never reused. A plan cites an entry as `standards/<file>.md` § `<ID>`.

## Topic → file map

| You need… | File | IDs | Source |
|---|---|---|---|
| TypeScript strict flags, `any`, `unknown`, narrowing, type predicates, assertions, exhaustive `switch` | `typescript.md` | `TS-01` to `TS-13` | typescriptlang.org (tsconfig reference, handbook) |
| Child processes, exit code, fatal errors, `stdout` / `stderr`, TTY, signals, `.env`, `parseArgs` | `node-process.md` | `PROC-01` to `PROC-16` | nodejs.org/docs/latest-v24.x/api (child_process, process, cli, environment_variables, util) |
| Paths, files, streams, error identification, ES modules | `node-io.md` | `IO-01` to `IO-16` | nodejs.org/docs/latest-v24.x/api (path, fs, stream, errors, esm) |
