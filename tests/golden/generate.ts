/**
 * Generate tests/golden/recommendations.json from live coaching output.
 * Run: npm run prepare:test && node out-tests/golden/generate.js
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { loadCoach } from "../harness";
import { captureRecommendations, stableStringify } from "./capture";
import { allGoldenFixtures, GOLDEN_JSON_PATH, strategiesForSet } from "./fixtures";

function main(): void {
  const ctx = loadCoach();
  const fixtures = allGoldenFixtures(ctx);
  const snapshots: Record<string, ReturnType<typeof captureRecommendations>> = {};

  fixtures.forEach((fx) => {
    const stratIds = strategiesForSet(ctx, fx.setId);
    stratIds.forEach((stratId) => {
      const st = Object.assign({}, fx.state, { set: fx.setId, strategy: stratId });
      const key = `${fx.id}__${fx.setId}__${stratId}`;
      snapshots[key] = captureRecommendations(ctx, st);
    });
  });

  const sorted: typeof snapshots = {};
  Object
    .keys(snapshots)
    .sort()
    .forEach((k) => {
    sorted[k] = snapshots[k];
  });

  fs.mkdirSync(path.dirname(GOLDEN_JSON_PATH), { recursive: true });
  fs.writeFileSync(GOLDEN_JSON_PATH, stableStringify(sorted), "utf8");
   
  console.log(`Wrote ${Object
    .keys(sorted)
    .length} snapshots → ${GOLDEN_JSON_PATH}`);
}

main();
