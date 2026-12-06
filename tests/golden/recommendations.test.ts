/**
 * Behavior lock: recommendations must stay identical through the OO refactor.
 * Regenerate with: npm run prepare:test && node out-tests/golden/generate.js
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { loadCoach, type CoachVm } from "../harness";
import { captureRecommendations, stableStringify, type GoldenBlob } from "./capture";
import { allGoldenFixtures, GOLDEN_JSON_PATH, strategiesForSet } from "./fixtures";

describe("golden-recommendations-lock", () => {
  let ctx: CoachVm;
  let expected: Record<string, GoldenBlob>;

  before(() => {
    ctx = loadCoach();
    assert.ok(fs.existsSync(GOLDEN_JSON_PATH), `missing golden file; run generate.js → ${GOLDEN_JSON_PATH}`);
    expected = JSON.parse(fs.readFileSync(GOLDEN_JSON_PATH, "utf8")) as Record<string, GoldenBlob>;
  });

  it("every fixture × strategy matches committed golden snapshot", () => {
    const fixtures = allGoldenFixtures(ctx);
    const actual: Record<string, GoldenBlob> = {};
    fixtures.forEach((fx) => {
      strategiesForSet(ctx, fx.setId).forEach((stratId) => {
        const st = Object.assign({}, fx.state, { set: fx.setId, strategy: stratId });
        const key = `${fx.id}__${fx.setId}__${stratId}`;
        actual[key] = captureRecommendations(ctx, st);
      });
    });

    const actualKeys = Object
      .keys(actual)
      .sort();
    const expectedKeys = Object
      .keys(expected)
      .sort();
    assert.deepEqual(actualKeys, expectedKeys, "golden key set drifted — regenerate if fixtures intentionally changed");

    actualKeys.forEach((key) => {
      assert.deepEqual(
        JSON.parse(stableStringify(actual[key])),
        JSON.parse(stableStringify(expected[key])),
        `golden mismatch: ${key}`
      );
    });
  });
});
