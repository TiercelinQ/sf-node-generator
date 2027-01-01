// Role: return only the requested Markdown sections of a file (plan task, solution design entry,
//   rule section, design-system or layout section), instead of reading the whole file.
// Inputs: <file> --list
//         <file> "<heading>" ["<heading>" ...]
//   A heading matches its exact text first, then as a prefix ending at a word boundary
//   ("T1" matches "T1 - Foundations", never "T10 - ..."; "1" matches "1. Design", never "1.1 Flow").
//   Case, backticks and a leading "§" are ignored. Lines inside fenced code blocks are never headings.
// Outputs: --list: one line per heading, "<line>: <#...> <text>".
//   Otherwise, for each heading: "--- <file>:<first line>-<last line>" then the section text, from the
//   heading to the next heading of the same or a higher level.
// Exit codes: 0 every heading found, 1 a heading is absent or ambiguous (candidates listed with their
//   line, the sections found are still printed), 4 invalid argument.
// Command replaced: whole-file reads of the plan, docs/specs/05-solution-design.md and the rule
//   sections cited by an Apply line, by the executor agent.
// Example: node .claude/scripts/read-section.mjs docs/plans/000-create-my-app.md "T3"

import { existsSync, readFileSync } from "node:fs";

const [file, ...queries] = process.argv.slice(2);
if (!file || !existsSync(file) || queries.length === 0) {
  console.error('Usage: read-section.mjs <file> --list | <file> "<heading>" ["<heading>" ...]');
  process.exit(4);
}

const lines = readFileSync(file, "utf8").split(/\r?\n/);
const headings = [];
let fence = "";
lines.forEach((line, i) => {
  const f = line.match(/^\s*(`{3,}|~{3,})/);
  if (f) {
    if (!fence) fence = f[1][0];
    else if (f[1][0] === fence) fence = "";
    return;
  }
  if (fence) return;
  const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
  if (h) headings.push({ level: h[1].length, text: h[2], line: i });
});

if (queries[0] === "--list") {
  for (const h of headings) console.log(`${h.line + 1}: ${"#".repeat(h.level)} ${h.text}`);
  process.exit(0);
}

const norm = (s) => s.replace(/`/g, "").replace(/^\s*§\s*/, "").replace(/\s+/g, " ").trim().toLowerCase();
const boundary = (text, q) => !/^([\p{L}\p{N}]|\.\p{N})/u.test(text.slice(q.length));

let failed = 0;
for (const query of queries) {
  const q = norm(query);
  let hits = headings.filter((h) => norm(h.text) === q);
  if (hits.length === 0) hits = headings.filter((h) => norm(h.text).startsWith(q) && boundary(norm(h.text), q));
  if (hits.length !== 1) {
    failed++;
    console.log(`${hits.length ? "ambiguous" : "absent"}: "${query}"`);
    for (const h of hits) console.log(`  ${h.line + 1}: ${"#".repeat(h.level)} ${h.text}`);
    continue;
  }
  const hit = hits[0];
  const next = headings.find((h) => h.line > hit.line && h.level <= hit.level);
  let end = next ? next.line : lines.length;
  while (end > hit.line + 1 && lines[end - 1].trim() === "") end--;
  console.log(`--- ${file}:${hit.line + 1}-${end}`);
  console.log(lines.slice(hit.line, end).join("\n"));
}
process.exit(failed ? 1 : 0);
