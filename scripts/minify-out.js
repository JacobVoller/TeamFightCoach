/**
 * Minify every .js file under out/ in place.
 * Keeps identifiers intact — classic multi-file globals must not be renamed.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "out");

function walkJs(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...walkJs(full));
    else if (name.endsWith(".js")) out.push(full);
  }
  return out;
}

async function main() {
  if (!fs.existsSync(outDir)) {
    console.error("minify-out: missing out/ — run build:compile first");
    process.exit(1);
  }

  const files = walkJs(outDir);
  if (!files.length) {
    console.error("minify-out: no .js files under out/");
    process.exit(1);
  }

  let before = 0;
  let after = 0;
  for (const file of files) {
    const code = fs.readFileSync(file, "utf8");
    before += Buffer.byteLength(code, "utf8");
    const result = await esbuild.transform(code, {
      loader: "js",
      minify: true,
      // Separate <script> tags share globals — never mangle names.
      minifyIdentifiers: false,
      minifySyntax: true,
      minifyWhitespace: true,
      target: "es2019",
      legalComments: "none"
    });
    fs.writeFileSync(file, result.code);
    after += Buffer.byteLength(result.code, "utf8");
  }

  const pct = before
    ? Math.round((1 - after / before) * 100)
    : 0;
  console.log(
    `Minified ${files.length} JS file(s) in out/ ` +
      `(${before} → ${after} bytes, −${pct}%)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
