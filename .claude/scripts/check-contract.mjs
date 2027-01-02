// Role: compare the file tree of the locked contract (docs/specs/04-architect.md, section "## 1.") with the disk,
//   and check that the locked solution design (docs/specs/05-solution-design.md) has its sections "## 1." and "## 2."
//   with at least one "### " feature entry in section 2.
// Inputs: <root> (root of the generated Salesforce CLI tool)
// Outputs: stdout = one "[missing] path" or "[undeclared] path" line per finding, then a total; "OK" if none.
//   missing: declared in the contract, absent from disk. undeclared: source file on disk (src/**/*.ts,
//   scripts/**/*.ts) absent from the contract (test/ is listed in section 7: not reported).
//   design: solution design file or section missing. Sections are found by their number, so the translated
//   titles do not matter.
// Exit codes: 0 no finding, 1 at least one finding, 2 contract or section 1 table not found, 4 invalid argument.
// Commands and libraries (rest of verification.md B.10) stay judged by the model.
// Command replaced: verification.md section B item 10, file part (/sf-node-p5-development end of plan,
//   /sf-node-add-feature, /sf-node-refactor-code).
// Example: node .claude/scripts/check-contract.mjs C:\projects\sf-export

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2];
if (!root || !existsSync(root)) {
  console.error("Usage: check-contract.mjs <root>");
  process.exit(4);
}

const contractPath = join(root, "docs", "specs", "04-architect.md");
if (!existsSync(contractPath)) {
  console.error("Contract not found: docs/specs/04-architect.md");
  process.exit(2);
}

// Section 1 = from the "## 1." heading to the next "## " heading.
const lines = readFileSync(contractPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
const start = lines.findIndex((l) => /^##\s+1\.\s/.test(l));
if (start === -1) {
  console.error('Section "## 1." not found in docs/specs/04-architect.md');
  process.exit(2);
}
const declared = new Set();
for (let i = start + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) {
  if (!lines[i].trimStart().startsWith("|")) continue;
  const firstCell = lines[i].split("|")[1] ?? "";
  const match = firstCell.match(/`([^`]+)`/);
  if (match) declared.add(match[1].trim().replace(/^\.\//, "").split("\\").join("/"));
}
if (declared.size === 0) {
  console.error('No `path` rows in the table of section "## 1."');
  process.exit(2);
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir)) {
    if (e === "node_modules" || e === "dist") continue;
    const p = join(dir, e);
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}
const rel = (f) => relative(root, f).split("\\").join("/");
const onDisk = [...walk(join(root, "src")), ...walk(join(root, "scripts"))].filter((f) => /\.ts$/.test(f)).map(rel);

const findings = [];

// Solution design: sections "## 1." and "## 2.", at least one "### " entry in section 2.
const designPath = join(root, "docs", "specs", "05-solution-design.md");
if (!existsSync(designPath)) {
  findings.push("[design] docs/specs/05-solution-design.md: not found");
} else {
  const dl = readFileSync(designPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
  const s1 = dl.findIndex((l) => /^##\s+1\.\s/.test(l));
  const s2 = dl.findIndex((l) => /^##\s+2\.\s/.test(l));
  if (s1 === -1) findings.push('[design] docs/specs/05-solution-design.md: section "## 1." not found');
  if (s2 === -1) {
    findings.push('[design] docs/specs/05-solution-design.md: section "## 2." not found');
  } else {
    let entries = 0;
    for (let i = s2 + 1; i < dl.length && !/^##\s/.test(dl[i]); i++) if (/^###\s/.test(dl[i])) entries++;
    if (entries === 0) findings.push('[design] docs/specs/05-solution-design.md: no "### " feature entry in section "## 2."');
  }
}

for (const path of declared) {
  if (!existsSync(join(root, path.replace(/\/$/, "")))) findings.push(`[missing] ${path}: declared in the contract, not on disk`);
}
for (const path of onDisk) {
  if (!declared.has(path)) findings.push(`[undeclared] ${path}: on disk, not in the contract`);
}

if (findings.length === 0) {
  console.log(`OK (${declared.size} declared paths checked)`);
  process.exit(0);
}
for (const f of findings) console.log(f);
console.log(`${findings.length} finding(s)`);
process.exit(1);
