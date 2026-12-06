/**
 * UI modules must store GameState, not CoachState, as the mutable source of truth.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "../harness";

const UI_DIRS = [
  path.join(ROOT, "src", "ui"),
  path.join(ROOT, "src", "app.ts")
];

function walk(entry: string): string[] {
  if (!fs.existsSync(entry))
    return [];

  const st = fs.statSync(entry);
  return (st.isFile())
    ? /\.(ts|js)$/.test(entry)
      ? [entry]
      : []
    : fs
      .readdirSync(entry)
      .flatMap((name) => walk(path.join(entry, name)));
}

describe("ui-game-state-store", () => {
  it("no UI module declares a CoachState field as stored state", () => {
    const files = UI_DIRS.flatMap(walk);
    assert.ok(files.length > 0, "expected ui/app sources");
    // Ban field-level CoachState storage (not local vars / params / derived getters).
    const banned = [
      /^\s*st\s*=\s*defaultState\s*\(/m,
      /^\s*st\s*:\s*CoachState\b/m,
      /^\s*[a-zA-Z_][a-zA-Z0-9_]*\s*:\s*CoachState\s*=/m
    ];
    files.forEach((file) => {
      const text = fs.readFileSync(file, "utf8");
      banned.forEach((re) => {
        assert.ok(!re.test(text), `${path.relative(ROOT, file)} matches ${re}`);
      });

      if (path.basename(file) === "app.ts") {
        assert.match(text, /\bgs\s*:\s*GameState\b/, "CoachApp must declare gs: GameState");
        assert.match(text, /get\s+st\s*\(\s*\)\s*:\s*CoachState/, "CoachApp.st must be a derived getter");
      }

    });
  });
});
