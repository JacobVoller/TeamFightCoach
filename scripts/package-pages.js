#!/usr/bin/env node
/**
 * Stage a GitHub Pages artifact at _site/:
 *   - Flatten out/* → _site/ (app at site root, not /out/)
 *   - Copy assets/ → _site/assets/
 *   - Rewrite ../assets/ → assets/ in HTML/JS/CSS so root serving works
 * Local file:// opens of out/ keep ../assets/ unchanged.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "out");
const assetsDir = path.join(root, "assets");
const siteDir = path.join(root, "_site");

function rmrf(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function copyRecursive(src, dest) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      copyRecursive(path.join(src, name), path.join(dest, name));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function rewriteAssets(dir) {
  let rewritten = 0;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      rewritten += rewriteAssets(p);
      continue;
    }
    if (!/\.(html|js|css)$/i.test(name)) continue;
    const before = fs.readFileSync(p, "utf8");
    const after = before.replace(/\.\.\/assets\//g, "assets/");
    if (after !== before) {
      fs.writeFileSync(p, after);
      rewritten += 1;
    }
  }
  return rewritten;
}

if (!fs.existsSync(outDir)) {
  console.error("package-pages: missing out/ — run npm run build first");
  process.exit(1);
}
if (!fs.existsSync(assetsDir)) {
  console.error("package-pages: missing assets/");
  process.exit(1);
}

rmrf(siteDir);
fs.mkdirSync(siteDir, { recursive: true });
copyRecursive(outDir, siteDir);
copyRecursive(assetsDir, path.join(siteDir, "assets"));
const n = rewriteAssets(siteDir);

if (!fs.existsSync(path.join(siteDir, "index.html"))) {
  console.error("package-pages: _site/index.html missing after flatten");
  process.exit(1);
}
if (fs.existsSync(path.join(siteDir, "out"))) {
  console.error("package-pages: unexpected _site/out/ nest");
  process.exit(1);
}

console.log(`package-pages: staged _site/ (rewrote ../assets/ in ${n} file(s))`);
