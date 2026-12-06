import * as fs from "node:fs";
import * as path from "node:path";

const prefixes = [
  "PLACE ", "MOVE ", "HOLD ", "BUY XP", "ROLL", "LEVEL ", "SAVE ", "ORDER:",
  "STRATEGY:", "COMBINE ", "Preferred components", "PIVOT ", "BUILD ", "PARK ",
  "PUT ", "BENCH ", "STAY at", "Need Complete", "KEEP ", "PLAY ", "Under ",
  "Level ", "Still ", "Vladimir", "Slam ", "Do not", "BUY every", "Field ",
  "Keep Hyperpop", "Buy XP", "Eclipse", "REFORGE", "REMOVE ", "SWAP ", "Raw ",
  "ADD ", "2-star", "Do 4 reroll", "PIVOT off", "PIVOT back"
];

const tips = new Set();

function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    const st = fs.statSync(p);
    if (st.isDirectory())
      walk(p);
    else if (f.endsWith(".ts")) {
      const t = fs.readFileSync(p, "utf8");
      const re = /["'`]((?:[^"'`\\]|\\.)*)["'`]/g;
      let m;
      while ((m = re.exec(t))) {
        const s = m[1]
          .replace(/\\n/g, "\n")
          .replace(/\\u2192/g, "\u2192");
        if (prefixes.some((pr) => s.startsWith(pr)) || /^ORDER:/.test(s))
          tips.add(s);
      }
    }
  }
}

walk("src/sets");
walk("src/logic");
console.log("tips", tips.size);
[...tips].sort().forEach((s) => console.log(JSON.stringify(s)));