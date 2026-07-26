import { readFileSync } from "node:fs";
import { encode as o200k } from "gpt-tokenizer/model/gpt-4o";
import { encode as cl100k } from "gpt-tokenizer/model/gpt-4";
import llama3 from "llama3-tokenizer-js";
import { GLYPHS, LETTERS, toGlyph, toGlyphCode } from "../src/alphabet.ts";

const FAMILIES: Array<[string, (s: string) => unknown[]]> = [
  ["o200k (GPT-4o/5)", o200k],
  ["cl100k (GPT-4/3.5)", cl100k],
  ["llama3 (128k BPE)", (s) => llama3.encode(s, { bos: false, eos: false })],
];

const ex = (n: string) =>
  readFileSync(`../examples/latin/${n}.mel`, "utf8");
const FILES = ["hello", "fizzbuzz", "cipher", "enchanting-table"];

console.log("=== 1. Does the result hold across tokenizer families? ===\n");
const rows: Record<string, unknown>[] = [];
for (const [fam, enc] of FAMILIES) {
  for (const f of FILES) {
    const latin = ex(f);
    const glyph = toGlyphCode(latin);
    rows.push({
      family: fam, file: f + ".mel",
      latin: enc(latin).length, glyph: enc(glyph).length,
      ratio: +(enc(glyph).length / enc(latin).length).toFixed(2),
    });
  }
}
console.table(rows);

console.log("\n=== 2. Per-glyph cost of MY chosen alphabet (o200k) ===\n");
const perGlyph = GLYPHS.map((g, i) => ({
  letter: LETTERS[i], glyph: g,
  codepoint: "U+" + g.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0"),
  tokens: o200k(g).length,
}));
console.table(perGlyph);
const total = perGlyph.reduce((a, r) => a + r.tokens, 0);
console.log(`mean ${(total / 26).toFixed(2)} tokens/glyph  ·  best ${Math.min(...perGlyph.map(r=>r.tokens))}  ·  worst ${Math.max(...perGlyph.map(r=>r.tokens))}`);

console.log("\n=== 3. COUNTER-EXAMPLE PASS: do single-token codepoints exist? ===\n");
const singles: string[] = [];
for (let cp = 0xa0; cp <= 0xffff; cp++) {
  if (cp >= 0xd800 && cp <= 0xdfff) continue;
  const ch = String.fromCodePoint(cp);
  if (o200k(ch).length === 1) singles.push(ch);
}
console.log(`single-token non-ASCII BMP codepoints in o200k: ${singles.length}`);
console.log(`sample: ${singles.slice(0, 60).join(" ")}`);
