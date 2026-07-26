import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";
import { encode as o200k } from "gpt-tokenizer/model/gpt-4o";
import { toGlyphCode } from "../src/alphabet.ts";

const client = new Anthropic();               // picks up the ant OAuth profile
const MODELS = ["claude-opus-5", "claude-haiku-4-5"];

async function count(model: string, text: string): Promise<number> {
  const r = await client.messages.countTokens({
    model, messages: [{ role: "user", content: text }],
  });
  return r.input_tokens;
}

const B = "../examples/latin";
const ex = (n: string) => readFileSync(`${B}/${n}.mel`, "utf8");
const NAMES = ["hello", "fizzbuzz", "cipher", "enchanting-table"];

for (const model of MODELS) {
  // message-structure overhead, so ratios aren't distorted
  const base = await count(model, "x");
  const overhead = base - 1;
  const adj = async (s: string) => (await count(model, s)) - overhead;

  console.log(`\n=== ${model}  (envelope overhead ${overhead} tok, subtracted) ===`);
  const rows = [];
  for (const n of NAMES) {
    const latin = ex(n), glyph = toGlyphCode(latin);
    const [l, g] = [await adj(latin), await adj(glyph)];
    rows.push({
      file: n + ".mel", latin: l, glyph: g,
      "glyph/latin": +(g / l).toFixed(2),
      "o200k ratio": +(o200k(glyph).length / o200k(latin).length).toFixed(2),
    });
  }
  console.table(rows);

  console.log("  per-keyword (latin -> glyph):");
  for (const w of ["say", "craft", "continue", "sharpness"]) {
    const [l, g] = [await adj(w), await adj(toGlyphCode(w))];
    console.log(`    ${w.padEnd(10)} ${String(l).padStart(2)} -> ${String(g).padStart(3)} tok`);
  }
}
