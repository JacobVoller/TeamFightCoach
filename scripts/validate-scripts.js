/** Fail CI when index.html / harness omit a compiled set script under out/sets. */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "out");
const indexPath = path.join(outDir, "index.html");
const harnessPath = path.join(root, "tests", "coach-page.ts");

function walkJs(dir, base) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.join(base, name).replace(/\\/g, "/");
    if (fs.statSync(full).isDirectory()) out.push(...walkJs(full, rel));
    else if (name.endsWith(".js")) out.push(rel);
  }
  return out;
}

function scriptSrcs(html) {
  const srcs = [];
  const re = /<script\s+src="([^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) srcs.push(m[1].replace(/^\.\//, ""));
  return srcs;
}

function harnessRels(src) {
  const block = src.match(/this\.rels\s*=\s*\[([\s\S]*?)\];/);
  if (!block) throw new Error("tests/coach-page.ts: could not find CoachPage.rels");
  const rels = [];
  const re = /"([^"]+\.js)"/g;
  let m;
  while ((m = re.exec(block[1]))) rels.push(m[1]);
  return rels;
}

if (!fs.existsSync(indexPath)) {
  console.error("validate-scripts: out/index.html missing — run build:compile first");
  process.exit(1);
}

const html = fs.readFileSync(indexPath, "utf8");
const indexScripts = scriptSrcs(html);
const setFiles = walkJs(path.join(outDir, "sets"), "sets");
const missingInIndex = setFiles.filter((rel) => indexScripts.indexOf(rel) < 0);
if (missingInIndex.length) {
  console.error("validate-scripts: out/index.html missing set scripts:\n  " + missingInIndex.join("\n  "));
  process.exit(1);
}

const harness = fs.readFileSync(harnessPath, "utf8");
const harnessScripts = harnessRels(harness);
const missingInHarness = setFiles.filter((rel) => harnessScripts.indexOf(rel) < 0);
if (missingInHarness.length) {
  console.error("validate-scripts: tests/coach-page.ts missing set scripts:\n  " + missingInHarness.join("\n  "));
  process.exit(1);
}

const coreExpected = [
  "data/comps.js",
  "data/items.js",
  "data.js",
  "logic/coach.js",
  "ui/view.js",
  "app.js"
];
const missingCore = coreExpected.filter((rel) => indexScripts.indexOf(rel) < 0);
if (missingCore.length) {
  console.error("validate-scripts: out/index.html missing core scripts:\n  " + missingCore.join("\n  "));
  process.exit(1);
}

console.log(`validate-scripts: ok (${setFiles.length} set scripts, ${indexScripts.length} index tags)`);
