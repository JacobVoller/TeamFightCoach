/**
 * Domain layer must not embed user-facing action display strings.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "../harness";

const FORBIDDEN_PREFIXES = [
  "PLACE ",
  "MOVE ",
  "HOLD ",
  "BUY XP",
  "ROLL",
  "LEVEL ",
  "SAVE ",
  "ORDER:",
  "STRATEGY:",
  "COMBINE ",
  "Preferred components:"
];

function walkTsFiles(dir: string, out: string[]): void {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory())
      walkTsFiles(full, out);
    else if (name.endsWith(".ts") && !name.endsWith(".d.ts"))
      out.push(full);
  }
}

function isForbiddenActionLiteral(lit: string): boolean {
  for (let i = 0; i < FORBIDDEN_PREFIXES.length; i++) {
    if (lit.startsWith(FORBIDDEN_PREFIXES[i]))
      return true;
  }
  return false;
}

function stringLiterals(source: string): string[] {
  const literals: string[] = [];
  const re = /["'`]((?:[^"'`\\]|\\.)*)["'`]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    literals.push(
      m[1]
        .replace(/\\n/g, "\n")
        .replace(/\\u2192/g, "\u2192")
    );
  }
  return literals;
}

describe("no-action-strings", () => {
  it("src/domain has no forbidden action-line string literals", () => {
    const domainDir = path.join(ROOT, "src", "domain");
    const files: string[] = [];
    walkTsFiles(domainDir, files);
    const hits: string[] = [];
    files.forEach((file: string) => {
      const rel = path.relative(ROOT, file);
      const text = fs.readFileSync(file, "utf8");
      stringLiterals(text).forEach((lit) => {
        const forbidden = isForbiddenActionLiteral(lit);
        if (forbidden)
          hits.push(`${rel}: ${lit.slice(0, 80)}`);
      });
    });
    assert.deepEqual(hits, [], `forbidden action strings in domain:\n${hits.join("\n")}`);
  });
});