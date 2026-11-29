"use strict";
/**
 * Read node --test TAP (file path arg or stdin) and print leaf failing test names.
 * Skips suite rollups (failureType: subtestsFailed).
 */
const fs = require("node:fs");

const raw =
  process.argv[2] && process.argv[2] !== "-"
    ? fs.readFileSync(process.argv[2], "utf8")
    : fs.readFileSync(0, "utf8");

const lines = raw.split(/\r?\n/);
const failing = [];

for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^\s*not ok \d+ - (.+)$/);
  if (!m) continue;

  let failureType = "";
  for (let j = i + 1; j < Math.min(i + 30, lines.length); j++) {
    const line = lines[j];
    if (/^\s*(ok |not ok |1\.\.|# )/.test(line) && j > i + 1) break;
    const ft = line.match(/^\s*failureType:\s*'?([A-Za-z]+)'?/);
    if (ft) {
      failureType = ft[1];
      break;
    }
  }
  if (failureType === "subtestsFailed") continue;
  failing.push(m[1].replace(/\s+$/, ""));
}

if (failing.length === 0) {
  process.exit(0);
}

console.error("");
console.error("TESTS FAILED — failing test(s):");
for (const name of failing) {
  console.error("  ✖ " + name);
}
console.error("");
process.exit(0);
