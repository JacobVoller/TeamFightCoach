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
  const parsed = yaml.load(raw, { schema: yaml.JSON_SCHEMA });
  if (!Array.isArray(parsed)) {
    throw new Error(`${rel}: expected a YAML list, got ${typeof parsed}`);
  }
  if (parsed.length === 0) {
    throw new Error(`${rel}: list is empty`);
  }
  return parsed;
}

function requireString(row, key, rel, idx) {
  const v = row && row[key];
  if (typeof v !== "string" || !v) {
    throw new Error(`${rel}[${idx}]: missing string "${key}"`);
  }
  return v;
}

function validateUniqueIds(list, rel) {
  const seen = Object.create(null);
  list.forEach((row, idx) => {
    const id = requireString(row, "id", rel, idx);
    if (seen[id]) throw new Error(`${rel}: duplicate id "${id}"`);
    seen[id] = true;
  });
  return seen;
}

function validateComps(comps) {
  validateUniqueIds(comps, "comps.yaml");
  comps.forEach((row, idx) => {
    requireString(row, "name", "comps.yaml", idx);
    if (row.sprite != null && (!Number.isInteger(row.sprite) || row.sprite < 0)) {
      throw new Error(`comps.yaml[${idx}]: sprite must be a non-negative integer`);
    }
  });
}

function validateItems(items, compIds) {
  validateUniqueIds(items, "items.yaml");
  items.forEach((row, idx) => {
    requireString(row, "name", "items.yaml", idx);
    const a = row.a;
    const b = row.b;
    // Display-only emblems may use null recipe halves; craftable items must name comps.
    if (a != null || b != null) {
      if (typeof a !== "string" || !a) throw new Error(`items.yaml[${idx}] (${row.id}): recipe a must be a comp id`);
      if (typeof b !== "string" || !b) throw new Error(`items.yaml[${idx}] (${row.id}): recipe b must be a comp id`);
      if (!compIds[a]) throw new Error(`items.yaml[${idx}] (${row.id}): recipe a "${a}" not in comps`);
      if (!compIds[b]) throw new Error(`items.yaml[${idx}] (${row.id}): recipe b "${b}" not in comps`);
    }
    if (row.sprite != null && (!Number.isInteger(row.sprite) || row.sprite < 0)) {
      throw new Error(`items.yaml[${idx}]: sprite must be a non-negative integer`);
    }
  });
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
validateComps(comps);
const compIds = Object.create(null);
comps.forEach((c) => { compIds[c.id] = true; });
validateItems(items, compIds);

emitGlobal("comps.js", "GAME_DATA_COMPS", comps, "comps.yaml");
emitGlobal("items.js", "GAME_DATA_ITEMS", items, "items.yaml");
