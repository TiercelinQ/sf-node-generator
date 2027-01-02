# Automated tests rules — Node CLI / TypeScript

## Activation

Conditional — enabled if Phase 1 tests = `Yes`.

If enabled:
- Test setup mandatory in the architectural contract (Phase 4).
- In the creation plan (`@references/rules/plan.md` § 5): `vitest`, the `"test"` script and the optional `vitest.config.ts` in T1, then a tests sub-task in T2, in T3 and in each feature task (the tests listed in its solution design entry).
- Dev dependency added: `vitest`.

If disabled:
- No test files, no tests sub-task in the plan. `/sf-node-run-tests` never scaffolds a suite unasked.

---

## Non-negotiable stack

- `vitest ^4.1.10` (unit + integration; native mocking via `vi`) — no other test framework, no `@testing-library`, no `jsdom` (headless CLI — there is no DOM to render).
- Default **`node`** test environment (vitest's default) — never set `jsdom`.

`package.json` scripts: `"test": "vitest run"` (+ `"test:watch": "vitest"`).
`vitest.config.ts` is **optional**: the `node` environment is the default, and Vite's resolver already handles TS/ESM extensionless imports under the `moduleResolution: "bundler"` tsconfig. Add a config only to set `test.include` or coverage.

---

## What to test, per layer

| Layer | Target | What to test |
| ----- | ------ | ------------ |
| `src/*` pure (`types.ts` guards, `config.ts` `resolveConfig`) | Logic | the precedence cascade (`defaults < .env < flags`); the validators / type guards |
| `src/output/*` | Formatters | the `csv` / `json` / `table` shape from sample rows; for `xlsx`, write to a temp file then re-read it with `exceljs` and assert the header row, a data cell, and a set column width (native table + autofit) |
| `src/progress.ts` | Reporter (disabled path) | tests are **not a TTY**, so `configureProgress` is never enabled: `step().succeed()` / `bar().done()` map to a `log` line and **write nothing to `stdout`** — spy on `log`/`process.stdout.write` and assert no progress content reaches `stdout`. Do **not** assert on animation frames |
| `src/sf/runner.ts` | Parsing + length handling | **mock `cross-spawn`**: the args array passed ends with `--json`; envelope `status !== 0` → `Result` error (`kind: "error"`); `ENOENT` → `Result` error with a clear "sf not found" message; unparseable output → `Result` error; an argument with a line break → `Result` error **without spawning**. With a small injected `cmdLineBudget`: an over-budget `run()` returns a clear "command line too long" error **without spawning**, and `runWithLargeArg` **spills** the value to a temp `--file` (mock `node:fs/promises`) instead of inline `--query` |
| `src/sf/helpers.ts` | Envelope mapping | inject a **fake `SfRunner`**: the args array a helper builds (user values discrete, line breaks of a SOQL replaced by spaces); the `sf` envelope mapped to the DTO (e.g. `nonScratchOrgs` + `scratchOrgs` merged into `OrgInfo[]`) |
| `src/sf/project.ts` | sfdx-project | **mock the fs read** of `sfdx-project.json`: valid → parsed; missing / invalid → `Result` error |
| `src/services/*` | Business logic | inject a **fake `SfHelpers`**; assert the business rule + `Result` flow (empty → `warning`, a helper failure propagated unmasked) |
| `src/commands/*` | Wiring | invalid flags rejected (the exit-2 usage path); success maps to the right formatter; the service is mocked |
| `src/prompts/*` (guided assistant only) | Assistant + guard | **mock `@clack/prompts`** (`vi.mock`): an assistant asks only the values not already known, returns a typed `Result`, a cancel (`isCancel`) returns the `Annulé.` error; `canPrompt()` is false when `stdin` or `stderr` is not a TTY and when `CI` is set (stub `process.stdin.isTTY` / `process.stderr.isTTY` / `process.env.CI`); no question is ever asked when the guard is false |
| `src/services/<flow>.service.ts` (guided assistant only) | Flow | inject **fake step services**: steps run in order, `--only` / `--skip` select the steps, an unknown step name is a `ValidationError`, the first failing step stops the flow and the `Result` lists the steps already done |

`Result<T>` and the named errors are owned by `@references/rules/architecture.md` / `@references/rules/errors.md` (`src/types.ts` + `src/errors.ts`) — the patterns below assume that shape.

---

## Conventions

- File naming: `[module].test.ts` under `test/`, **mirroring `src/`** (`test/sf/runner.test.ts`, `test/services/org.service.test.ts`, `test/output/csv.test.ts`, `test/config.test.ts`).
- Test names: explicit French behavior — **always French**, independent of the user's interface language — e.g. `rejette_un_alias_vide`, `mappe_un_status_non_zero_en_erreur`.
- No `expect(true).toBe(true)`, no empty test, no `it.skip` left behind, no `any` in test code without justification.
- **No real network, no real `sf`, no real org, no real filesystem** — mock `cross-spawn` (runner) and the fs read (`project.ts`) with `vi.mock`. A test must never spawn a `sf` process.
- No arbitrary `setTimeout` waits — `await` the operation, or drive the mocked child's events synchronously (below).

---

## Runner test pattern (mandatory)

Mock `cross-spawn`; drive a fake child (an `EventEmitter` with `stdout` / `stderr` sub-emitters) to exercise each parse branch. No process is spawned. The injected binary is a path (`/opt/sf`): a bare `sf` would be searched in the PATH of the machine that runs the tests (`findOnPath`, `@references/rules/sf-cli.md`).

```ts
import { EventEmitter } from "node:events";
import { describe, it, expect, vi, beforeEach } from "vitest";
import spawn from "cross-spawn";
import { SfRunner } from "../../src/sf/runner";

vi.mock("cross-spawn");

/** Fake child process: no real spawn, events driven by the test. */
function fakeChild() {
  const stream = () => Object.assign(new EventEmitter(), { setEncoding: vi.fn() });   // the runner sets utf8 on both streams
  return Object.assign(new EventEmitter(), { stdout: stream(), stderr: stream() });
}

describe("sf/runner", () => {
  beforeEach(() => vi.mocked(spawn).mockReset());

  it("passe un tableau d'arguments terminé par --json", async () => {
    const child = fakeChild();
    vi.mocked(spawn).mockReturnValue(child as never);
    const p = new SfRunner(() => "/opt/sf").run(["org", "list"]);
    child.stdout.emit("data", JSON.stringify({ status: 0, result: [] }));
    child.emit("close", 0);
    const res = await p;
    expect(res.ok).toBe(true);
    // read the call field by field: a failed toHaveBeenCalledWith would print the whole environment in the test log
    const [bin, args, options] = vi.mocked(spawn).mock.calls[0];
    expect(bin).toBe("/opt/sf");
    expect(args).toEqual(["org", "list", "--json"]);
    expect(options?.env?.NoDefaultCurrentDirectoryInExePath).toBe("1");
    expect(child.stdout.setEncoding).toHaveBeenCalledWith("utf8");   // without it, an accent cut between two chunks is damaged
  });

  it("mappe un status non zero en erreur", async () => {
    const child = fakeChild();
    vi.mocked(spawn).mockReturnValue(child as never);
    const p = new SfRunner(() => "/opt/sf").run(["data", "query", "--query", "SELECT Id FROM Account"]);
    child.stdout.emit("data", JSON.stringify({ status: 1, name: "InvalidQuery", message: "MALFORMED" }));
    child.emit("close", 1);
    const res = await p;
    expect(res.ok).toBe(false);
    // the runner returns a plain Result error (kind/message), not a named-error instance
    if (!res.ok) { expect(res.error.kind).toBe("error"); expect(res.error.message).toBe("MALFORMED"); }
  });

  it("mappe un ENOENT en SfCliNotFoundError", async () => {
    const child = fakeChild();
    vi.mocked(spawn).mockReturnValue(child as never);
    const p = new SfRunner(() => "/opt/sf").run(["org", "list"]);
    const enoent: NodeJS.ErrnoException = new Error("spawn sf ENOENT");
    enoent.code = "ENOENT";
    child.emit("error", enoent);
    const res = await p;
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.message).toMatch(/introuvable|not found/i); // ENOENT → clear "sf not found" Result error
  });

  it("mappe une sortie illisible en erreur", async () => {
    const child = fakeChild();
    vi.mocked(spawn).mockReturnValue(child as never);
    const p = new SfRunner(() => "/opt/sf").run(["org", "list"]);
    child.stdout.emit("data", "not json");
    child.emit("close", 0);
    expect((await p).ok).toBe(false);
  });

  it("refuse un retour à la ligne sans lancer sf", async () => {
    const res = await new SfRunner(() => "/opt/sf").run(["data", "query", "--query", "SELECT Id\nFROM Account"]);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.message).toMatch(/retour à la ligne|line break/i);
    expect(spawn).not.toHaveBeenCalled();   // cmd.exe would drop the end of the command, --json included
  });

  it("garde une commande trop longue sans lancer sf", async () => {
    // small injected budget forces the guard; the platform default (win32 6000 / else 100000) is not needed for the test
    const res = await new SfRunner(() => "/opt/sf", 50).run(["data", "query", "--query", "SELECT " + "Id,".repeat(50)]);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.message).toMatch(/trop longue|too long/i);
    expect(spawn).not.toHaveBeenCalled();   // the guard returns before spawning
  });
});
```

For the spill path, add `vi.mock("node:fs/promises", () => ({ mkdtemp: vi.fn(async () => "/tmp/sf-node-x"), writeFile: vi.fn(async () => {}), rm: vi.fn(async () => {}) }))` at file top, then, inside the same `describe`:

```ts
it("bascule une SOQL trop longue sur --file (fichier temporaire)", async () => {
  const child = fakeChild();
  vi.mocked(spawn).mockReturnValue(child as never);
  const runner = new SfRunner(() => "/opt/sf", 150);   // the inline form overflows, the file form fits
  const p = runner.runWithLargeArg(["data", "query"],
    { inlineFlag: "--query", fileFlag: "--file", value: "SELECT " + "Id,".repeat(50), ext: ".soql" });
  await vi.waitFor(() => expect(spawn).toHaveBeenCalled());   // the temp file is written before the spawn
  child.stdout.emit("data", JSON.stringify({ status: 0, result: { records: [] } }));
  child.emit("close", 0);
  await p;
  const passed = vi.mocked(spawn).mock.calls[0][1] as string[];
  expect(passed).toContain("--file");     // spilled to a file, not inline --query
  expect(passed).not.toContain("--query");
});
```

## Helpers test pattern (fake runner)

Inject a **fake `SfRunner`** — assert the args array a helper builds and how it maps the `sf` envelope to the DTO. No `cross-spawn`, no process.

```ts
import { describe, it, expect } from "vitest";
import type { LargeArg, SfRunner } from "../../src/sf/runner";
import { SfHelpers } from "../../src/sf/helpers";

/** Fake runner: records the args it received, returns a canned envelope result. */
function fakeRunner(data: unknown, calls: string[][] = []): SfRunner {
  const run = async (args: string[]) => { calls.push(args); return { ok: true, data }; };
  return { run, runWithLargeArg: (base: string[], large: LargeArg) => run([...base, large.inlineFlag, large.value]) } as unknown as SfRunner;
}

describe("sf/helpers", () => {
  it("fusionne nonScratchOrgs et scratchOrgs en une seule liste", async () => {
    const helpers = new SfHelpers(fakeRunner({ nonScratchOrgs: [{ username: "a@b.c" }], scratchOrgs: [{ username: "s@b.c" }] }));
    const res = await helpers.listOrgs();
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toHaveLength(2);
  });

  it("passe la SOQL comme un seul élément d'argv", async () => {
    const calls: string[][] = [];
    await new SfHelpers(fakeRunner({ records: [] }, calls)).query("SELECT Id FROM Account");
    expect(calls[0]).toEqual(["data", "query", "--query", "SELECT Id FROM Account"]);
  });

  it("remplace les retours à la ligne d'une SOQL par des espaces", async () => {
    const calls: string[][] = [];
    await new SfHelpers(fakeRunner({ records: [] }, calls)).query("SELECT Id\r\nFROM Account\nLIMIT 1");
    expect(calls[0]).toEqual(["data", "query", "--query", "SELECT Id FROM Account LIMIT 1"]);
  });
});
```

## Service test pattern (fake helpers)

Inject a **fake `SfHelpers`** — the service owns the business rule, not the `sf` envelope. Assert the domain decision and that a helper failure propagates unmasked.

```ts
import { describe, it, expect } from "vitest";
import type { SfHelpers } from "../../src/sf/helpers";
import { OrgService } from "../../src/services/org.service";

/** Minimal fake helpers returning a canned Result — the service never spawns and never parses an envelope. */
function helpersReturning(res: Awaited<ReturnType<SfHelpers["listOrgs"]>>): SfHelpers {
  return { listOrgs: async () => res } as unknown as SfHelpers;
}

describe("services/org.service", () => {
  it("renvoie un warning quand aucune org n'est authentifiée", async () => {
    const res = await new OrgService(helpersReturning({ ok: true, data: [] })).listOrgs();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.kind).toBe("warning"); // empty → non-fatal (exit stays 0) — @references/rules/errors.md
  });

  it("propage une erreur du helper sans la masquer", async () => {
    const res = await new OrgService(helpersReturning({ ok: false, error: { kind: "error", message: "échec" } })).listOrgs();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.kind).toBe("error");
  });

  it("mappe la liste des orgs renvoyée par le helper", async () => {
    const res = await new OrgService(helpersReturning({ ok: true, data: [{ username: "a@b.c" }] })).listOrgs();
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toHaveLength(1);
  });
});
```

---

## Anti-patterns — what NOT to do

- **Do not** write `expect(true).toBe(true)`, an empty test, or a left-over `it.skip`.
- **Do not** spawn the real `sf` CLI, reach an org, or hit the network — mock `cross-spawn` and the fs read.
- **Do not** read or write a real `sfdx-project.json` on disk — mock the fs read in `project.ts` tests.
- **Do not** use an arbitrary `setTimeout` wait — `await` the call or drive the fake child's events.
- **Do not** assert on `stdout` / `process.exit` from inside a service or runner test — the stream split and exit-code mapping are `cli.ts`'s job; test the returned `Result`, not the process.
- **Do not** add `@testing-library` / `jsdom` or a second framework — `vitest` only, `node` environment.
- **Do not** create a test suite when Phase 1 tests = No (`/sf-node-run-tests` never scaffolds one unasked).

## Integrity verification

Detailed in `@references/rules/verification.md`. Key points (if enabled): `test/` mirrors `src/`, vitest only (`node` environment — no jsdom, no second framework); no real network, `sf` process, org, or filesystem — `cross-spawn` and fs reads mocked, a test never spawns `sf`; test names in explicit French; runner tests cover the `--json` args array, the refused line break, non-zero status, `ENOENT`, unparseable output, and the length-guard / temp-file spill paths; services and helpers tested with injected fakes (`Result` flow asserted, not `stdout`/`process.exit`); `npm test` exits 0 as part of the blocking chain; no suite scaffolded when Phase 1 tests = No. Run silently; report only on a discrepancy.
