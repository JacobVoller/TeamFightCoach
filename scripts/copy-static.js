/** Copy static page files from src/ into out/ after tsc. */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "out");
fs.mkdirSync(outDir, { recursive: true });

for (const name of ["index.html", "styles.css"]) {
  const from = path.join(root, "src", name);
  const to = path.join(outDir, name);
  fs.copyFileSync(from, to);
  console.log(`Copied ${path.relative(root, from)} → ${path.relative(root, to)}`);
}
