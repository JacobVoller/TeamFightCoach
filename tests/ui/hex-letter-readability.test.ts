import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { loadCoach, ROOT } from "../harness";

/** WCAG 2.x relative luminance of an `rgb(r,g,b)` string. */
const luminance = (rgb: string): number => {
  const m = rgb.match(/^rgb\((\d+),(\d+),(\d+)\)$/);
  assert.ok(m, rgb);
  const [r, g, b] = [m![1], m![2], m![3]].map((c) => {
    const v = parseInt(c, 10) / 255;
    return v <= 0.03928
      ? v / 12.92
      : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const css = fs.readFileSync(path.join(ROOT, "src", "styles.css"), "utf8");
const letterRule = ((): string => {
  const m = css.match(/\.hex-portrait--letter > \.hex-letter \{([\s\S]*?)\n\}/);
  assert.ok(m, ".hex-portrait--letter > .hex-letter rule exists");
  return m![1];
})();

describe("hex letter readability (all strategies)", () => {
  it("the letter keeps the Units-card fill and carries a light halo ring plus a dark outer edge", () => {
    assert.match(letterRule, /color:\s*var\(--letter-fg\b/, "fill stays the card colour (--letter-fg)");
    const shadow = (letterRule.match(/text-shadow:([\s\S]*?);/) || [])[1] || "";
    const lights = shadow.match(/var\(--letter-halo, #fff\)/g) || [];
    assert.ok(lights.length >= 12, `halo ring needs enough light shadow layers to close the outline, got ${lights.length}`);
    // Offsets are in em so the halo scales with the per-glyph font size.
    assert.match(shadow, /0\.07em 0 0 var\(--letter-halo/);
    assert.match(shadow, /rgba\(0, 0, 0, [\d.]+\)\s*$/, "soft dark outer edge is the last (bottom) layer");
    assert.doesNotMatch(letterRule, /--letter-halo\s*:/, "halo colour is only overridable from outside, never per-unit");
  });

  it("every unit's card colour reads >= 4.5:1 against the light halo (WCAG AA), across all sets", () => {
    const ctx = loadCoach();
    const units = Object.values(ctx.UNIT);
    assert.ok(units.length > 40, `expected units from every set, got ${units.length}`);
    const haloL = luminance("rgb(255,255,255)");
    let worst = Infinity;
    for (const u of units) {
      const ratio = contrast(luminance(ctx.coachView.hexLetterColor(u)), haloL);
      worst = Math.min(worst, ratio);
      assert.ok(ratio >= 4.5, `${u.id} ${ctx
        .coachView
        .hexLetterColor(u)} vs halo = ${ratio.toFixed(2)}:1`);
    }
    assert.ok(worst >= 4.5, String(worst));
  });
});
