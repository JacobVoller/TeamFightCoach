/**
 * domain/ must not import ui/ or use DOM / browser APIs.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "../harness";

const DOMAIN_DIR = path.join(ROOT, "src", "domain");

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

describe("domain-layer-guard", () => {
  it("domain sources never reference ui/ or DOM APIs", () => {
    const files = walk(DOMAIN_DIR).filter((f) => /\.(ts|js)$/.test(f));
    assert.ok(files.length > 0, "expected domain source files");
    const banned = [
      /from\s+["'].*ui\//,
      /require\(["'].*ui\//,
      /\bdocument\b/,
      /\bwindow\b/,
      /\blocalStorage\b/,
      /\bHTMLElement\b/,
      /\binnerHTML\b/
    ];
    files.forEach((file) => {
      const text = fs.readFileSync(file, "utf8");
      banned.forEach((re) => {
        assert.ok(!re.test(text), `${path.relative(ROOT, file)} matches ${re}`);
      });
    });
  });
});
