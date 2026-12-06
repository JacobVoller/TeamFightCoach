import * as fs from "node:fs";

const golden = JSON.parse(fs.readFileSync("tests/golden/recommendations.json", "utf8"));
const texts = new Set();
for (const k of Object.keys(golden)) {
  for (const a of golden[k].actions || [])
    texts.add(a.text);
  for (const r of golden[k].decide?.reasons || [])
    texts.add(r);
}

function isParameterized(t) {
  if (/^MOVE .+ to row \d+, column \d+$/.test(t))
    return true;
  if (/^PLACE .+ on .+$/.test(t))
    return true;
  if (/^HOLD .+ on bench$/.test(t))
    return true;
  if (/^HOLD .+ \u2192 /.test(t))
    return true;
  if (/^COMBINE /.test(t))
    return true;
  if (/^Preferred components:/.test(t))
    return true;
  if (/^Need Complete:/.test(t))
    return true;
  if (/^SAVE to \d+ gold\.$/.test(t))
    return true;
  if (/^ROLL for /.test(t))
    return true;
  if (/^BUY XP/.test(t))
    return true;
  if (/^LEVEL /.test(t))
    return true;
  if (/^STAY at level/.test(t))
    return true;
  if (/^BUILD .+ for .+$/.test(t))
    return true;
  if (/^BENCH /.test(t))
    return true;
  if (/^MOVE .+ off .+/.test(t))
    return true;
  if (/^PARK /.test(t))
    return true;
  if (/^PUT /.test(t))
    return true;
  return false;
}

function slug(text) {
  const base = text
    .slice(0, 48)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return base || "tip";
}

const staticTexts = [...texts].filter((t) => !isParameterized(t)).sort();
const lines = [
  "/** UI-owned fixed coaching copy (ORDER / STRATEGY / prose tips). */",
  "const ACTION_PROSE_COPY: Record<string, string> = {"
];
const used = {};
for (const text of staticTexts) {
  let code = slug(text);
  if (text.startsWith("ORDER:"))
    code = "order." + code;
  else if (text.startsWith("STRATEGY:"))
    code = "strategy." + code;
  else if (text.startsWith("PIVOT "))
    code = "pivot." + code;
  else
    code = "tip." + code;
  if (used[code]) {
    let n = 2;
    while (used[`${code}_${n}`])
      n += 1;
    code = `${code}_${n}`;
  }
  used[code] = true;
  lines.push(`  ${JSON.stringify(code)}: ${JSON.stringify(text)},`);
}
lines.push("};");
lines.push("");
lines.push("const ACTION_PROSE_BY_TEXT: Record<string, string> = {};");
lines.push('Object.keys(ACTION_PROSE_COPY).forEach((code) => {');
lines.push("  ACTION_PROSE_BY_TEXT[ACTION_PROSE_COPY[code]] = code;");
lines.push("});");
lines.push("");
lines.push("function proseReasonCodeForText(text: string): string | null {");
lines.push("  return ACTION_PROSE_BY_TEXT[String(text || \"\")] || null;");
lines.push("}");
lines.push("");
lines.push("function formatProseCopy(code: string): string {");
lines.push("  return ACTION_PROSE_COPY[String(code || \"\")] || \"\";");
lines.push("}");

fs.writeFileSync("src/ui/action-copy.ts", lines.join("\n"));
console.log("wrote", staticTexts.length, "static tips to src/ui/action-copy.ts");