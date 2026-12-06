/**
 * Shared layers must not special-case Hyperpop Reroll.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "../harness";

const HYPERPOP_STRAT = path.join(ROOT, "src", "sets", "19", "strats", "hyperpop-reroll");

function walk(dir: string): string[] {
  return (!fs.existsSync(dir))
    ? []
    : fs
      .readdirSync(dir)
      .flatMap((name) => {
        const full = path.join(dir, name);
        return fs
          .statSync(full)
          .isDirectory()
          ? walk(full)
          : [full];
      });
}

function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function rel(file: string): string {
  return path
    .relative(ROOT, file)
    .replace(/\\/g, "/");
}

function collectSources(entries: string[], filter: (file: string) => boolean): string[] {
  const out: string[] = [];
  entries.forEach((entry) => {
    if (!fs.existsSync(entry))
      return;

    if (fs
      .statSync(entry)
      .isDirectory()) {
      walk(entry)
        .filter(filter)
        .forEach((f) => out.push(f));
      return;
    }

    if (filter(entry))
      out.push(entry);
  });
  return out;
}

const tsFilter = (f: string) => /\.ts$/.test(f) && !/\.d\.ts$/.test(f);

describe("strategy-encapsulation-guard", () => {
  it("shared layers do not special-case hyperpop-reroll", () => {
    const logicSets = path.join(ROOT, "src", "logic", "sets.ts");
    const sharedFiles = collectSources(
      [
        path.join(ROOT, "src", "app.ts"),
        path.join(ROOT, "src", "ui"),
        path.join(ROOT, "src", "logic"),
        path.join(ROOT, "src", "domain")
      ],
      (f) => {
        return (!tsFilter(f))
          ? false
          : (f === logicSets)
          ? false
          : true;
      }
    );
    assert.ok(sharedFiles.length > 0, "expected shared layer sources");

    const hyperpopSingleton = /set19HyperpopRerollStrategy/;
    const hideSeraphine = /hideSeraphine/i;
    const teemoPark = /HOLDER_SCORE_TEEMO_PARK/;
    const hyperpopIdCompare =
      /(strategy|strategyId)\s*===\s*["']hyperpop-reroll["']|["']hyperpop-reroll["']\s*===\s*(strategy|strategyId)/;

    const allowedSingleton = new Set(
      walk(HYPERPOP_STRAT)
        .filter(tsFilter)
        .map(rel)
    );
    walk(path.join(ROOT, "tests", "sets", "19"))
      .filter(tsFilter)
      .forEach((f) => {
      allowedSingleton.add(rel(f));
    });

    const allowedHideSeraphine = new Set(
      walk(HYPERPOP_STRAT)
        .filter(tsFilter)
        .map(rel)
    );

    const violations: string[] = [];

    sharedFiles.forEach((file) => {
      const text = stripComments(fs.readFileSync(file, "utf8"));
      const r = rel(file);

      if (hyperpopSingleton.test(text) && !allowedSingleton.has(r)) {
        violations.push(`${r}: set19HyperpopRerollStrategy`);
      }

      if (hideSeraphine.test(text) && !allowedHideSeraphine.has(r)) {
        violations.push(`${r}: hideSeraphine`);
      }

      if (teemoPark.test(text)) {
        violations.push(`${r}: HOLDER_SCORE_TEEMO_PARK`);
      }

      if (hyperpopIdCompare.test(text)) {
        violations.push(`${r}: hyperpop-reroll strategy id comparison`);
      }

    });

    assert.equal(
      violations.join("\n"),
      "",
      violations.length
        ? `strategy encapsulation violations:\n${violations.join("\n")}`
        : undefined
    );
  });
});