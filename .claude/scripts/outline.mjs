// Role: print the public outline of TypeScript modules, without function bodies, so the executor agent reads
//   a whole file only when the task modifies it.
// Inputs: <project-root> <file.ts> [<file> ...]
//   The TypeScript compiler is loaded from <project-root>/node_modules (parse only, no typecheck).
// Outputs: stdout = per file: "## <path>", then each exported declaration with its line ("[L<n>]") and the first
//   line of its TSDoc: functions (signature), classes (header, constructor, public methods and
//   properties), interfaces, type aliases and enums (whole text), constants (name and type), default exports.
//   Other declarations are left out, except interfaces and type aliases.
// Exit codes: 0 every file parsed, 1 a file has a syntax error (reported, the others are printed),
//   4 invalid argument or typescript not found in the project.
// Command replaced: whole-file reads of existing modules by the sf-node-executor agent.
// Example: node .claude/scripts/outline.mjs C:\projects\sf-export src/services/org.service.ts src/cli.ts

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const [root, ...files] = process.argv.slice(2);
if (!root || files.length === 0 || files.some((f) => !existsSync(resolve(root, f)))) {
  console.error("Usage: outline.mjs <project-root> <file.ts> [<file> ...]");
  process.exit(4);
}

let ts;
try {
  ts = createRequire(join(resolve(root), "package.json"))("typescript");
} catch {
  console.error(`typescript not found in ${join(resolve(root), "node_modules")}: read the files whole.`);
  process.exit(4);
}

const has = (node, kind) => (ts.canHaveModifiers(node) ? ts.getModifiers(node) ?? [] : []).some((m) => m.kind === kind);
const flat = (s) => s.replace(/\s+/g, " ").trim();

function outlineFile(path) {
  const text = readFileSync(path, "utf8");
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out = [`## ${path}`];
  const errors = sf.parseDiagnostics ?? [];
  if (errors.length) {
    const { line } = sf.getLineAndCharacterOfPosition(errors[0].start);
    out.push(`syntax error: line ${line + 1}: ${ts.flattenDiagnosticMessageText(errors[0].messageText, " ")}`);
    return { out, failed: true };
  }
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const doc = (node) => {
    const ranges = ts.getLeadingCommentRanges(text, node.pos) ?? [];
    const last = ranges.filter((r) => text.startsWith("/**", r.pos)).pop();
    if (!last) return "";
    const first = text
      .slice(last.pos + 3, last.end - 2)
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*\*?\s?/, "").trim())
      .find((l) => l && !l.startsWith("@"));
    return first ? `  // ${first}` : "";
  };
  const head = (node, body) => flat(text.slice(node.getStart(sf), body ? body.getStart(sf) : node.end));
  const emit = (indent, src, node) => out.push(`${indent}${src}  [L${lineOf(node)}]${doc(node)}`);

  for (const st of sf.statements) {
    const exported = has(st, ts.SyntaxKind.ExportKeyword) || ts.isExportAssignment(st);
    const typeOnly = ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st);
    if (!exported && !typeOnly) continue;
    if (ts.isFunctionDeclaration(st)) {
      emit("", head(st, st.body), st);
    } else if (ts.isClassDeclaration(st)) {
      const open = text.indexOf("{", st.name ? st.name.end : st.getStart(sf));
      emit("", `${flat(text.slice(st.getStart(sf), open))} {`, st);
      for (const m of st.members) {
        if (has(m, ts.SyntaxKind.PrivateKeyword) || (m.name && ts.isPrivateIdentifier(m.name))) continue;
        if (ts.isConstructorDeclaration(m) || ts.isMethodDeclaration(m) || ts.isGetAccessor(m) || ts.isSetAccessor(m)) {
          emit("  ", head(m, m.body), m);
        } else if (ts.isPropertyDeclaration(m)) {
          emit("  ", head(m, m.initializer).replace(/\s*=$/, ""), m);
        }
      }
      out.push("}");
    } else if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) {
      emit("", text.slice(st.getStart(sf), st.end), st);
    } else if (ts.isVariableStatement(st)) {
      const keyword = st.declarationList.flags & ts.NodeFlags.Const ? "const" : "let";
      for (const d of st.declarationList.declarations) {
        const init = d.initializer;
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
          emit("", `export ${keyword} ${flat(d.name.getText(sf))} = ${head(init, init.body)}`, d);
        } else {
          const type = d.type ? `: ${flat(d.type.getText(sf))}` : "";
          emit("", `export ${keyword} ${flat(d.name.getText(sf))}${type}${init ? " = ..." : ""}`, d);
        }
      }
    } else {
      emit("", flat(text.slice(st.getStart(sf), st.end)).slice(0, 160), st);
    }
  }
  return { out, failed: false };
}

let failed = 0;
for (const f of files) {
  const result = outlineFile(resolve(root, f));
  if (result.failed) failed++;
  console.log(`${result.out.join("\n")}\n`);
}
process.exit(failed ? 1 : 0);
