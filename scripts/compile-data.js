/** Compile data/*.yaml → out/data/*.js globals for the classic-script runtime. */
"use strict";
const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");

const root = path.join(__dirname, "..");
const dataDir = path.join(root, "data");
const outDir = path.join(root, "out", "data");

function loadYamlList(rel) {
  const file = path.join(dataDir, rel);
  const raw = fs.readFileSync(file, "utf8");
  const parsed = yaml.load(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`${rel}: expected a YAML list, got ${typeof parsed}`);
  }
  if (parsed.length === 0) {
    throw new Error(`${rel}: list is empty`);
  }
  return parsed;
}

function emitGlobal(outName, globalName, value, sourceRel) {
  const body = JSON.stringify(value, null, 2);
  const code =
    `/* Generated from data/${sourceRel} — do not edit. */\n` +
    `var ${globalName} = ${body};\n`;
  const to = path.join(outDir, outName);
  fs.writeFileSync(to, code, "utf8");
  console.log(`Wrote ${path.relative(root, to)} (${value.length} entries)`);
}

fs.mkdirSync(outDir, { recursive: true });

const comps = loadYamlList("comps.yaml");
const items = loadYamlList("items.yaml");

emitGlobal("comps.js", "GAME_DATA_COMPS", comps, "comps.yaml");
emitGlobal("items.js", "GAME_DATA_ITEMS", items, "items.yaml");
