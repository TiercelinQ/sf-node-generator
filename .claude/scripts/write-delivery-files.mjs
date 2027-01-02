// Role: write the Phase 5 delivery settings into a generated Salesforce CLI tool, from the template
//   .claude/templates/delivery/settings.delivered.json: <root>/.claude/settings.json.
// Inputs: <root>
// Outputs: stdout = one "written <path>" line. An existing file is overwritten (Phase 5 replayed).
// Exit codes: 0 file written, 4 invalid argument, missing root or missing template.
// Command replaced: /sf-node-p5-development, delivery files, ".claude/settings.json" deliverable.
// Example: node .claude/scripts/write-delivery-files.mjs C:\projects\sf-export

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [root, ...extra] = process.argv.slice(2);
if (!root || !existsSync(root) || extra.length > 0) {
  console.error("Usage: write-delivery-files.mjs <root>");
  process.exit(4);
}

const settingsTemplate = join(dirname(fileURLToPath(import.meta.url)), "..", "templates", "delivery", "settings.delivered.json");
if (!existsSync(settingsTemplate)) {
  console.error(`Template not found: ${settingsTemplate}`);
  process.exit(4);
}

const settingsPath = join(root, ".claude", "settings.json");
mkdirSync(dirname(settingsPath), { recursive: true });
writeFileSync(settingsPath, readFileSync(settingsTemplate, "utf8"), "utf8");
console.log(`written ${settingsPath}`);
