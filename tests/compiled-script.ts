import * as fs from "node:fs";
import * as path from "node:path";

export class CompiledScript {
  rel: string;
  filename: string;
  code: string;

  constructor(outDir: string, rel: string) {
    this.rel = rel;
    this.filename = path.join(outDir, rel);
    this.code = fs.readFileSync(this.filename, "utf8");
  }
}