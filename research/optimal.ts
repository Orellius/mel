import { readFileSync } from "node:fs";
import { encode as o200k } from "gpt-tokenizer/model/gpt-4o";
import { LETTERS } from "../src/alphabet.ts";

// Build the BEST POSSIBLE 26-glyph alphabet: single-token, non-ASCII, visually distinct-ish
const singles: string[] = [];
for (let cp = 0xa0; cp <= 0xffff; cp++) {
  if (cp >= 0xd800 && cp <= 0xdfff) continue;
  const ch = String.fromCodePoint(cp);
  if (o200k(ch).length === 1) singles.push(ch);
}
// prefer symbol-looking codepoints over letters, so it still reads as a cipher
const symbolish = singles.filter((c) => /[\p{S}\p{P}]/u.test(c) && !/[\p{ASCII}]/u.test(c));
const OPT = symbolish.slice(0, 26);

const optMap = new Map<string, string>();
LETTERS.split("").forEach((l, i) => { optMap.set(l, OPT[i]!); optMap.set(l.toUpperCase(), OPT[i]!); });
const toOptimal = (s: string) => Array.from(s, (c) => optMap.get(c) ?? c).join("");

// code-aware (skip strings + comments), same rule as MEL's own transliterator
function optCode(src: string): string {
  const chars = Array.from(src); let out = ""; let i = 0;
  while (i < chars.length) {
    const ch = chars[i]!;
    if (ch === "#") { while (i < chars.length && chars[i] !== "\n") out += chars[i++]; continue; }
    if (ch === '"') { out += chars[i++]!;
      while (i < chars.length) { const inner = chars[i]!; out += inner; i++;
        if (inner === "\\" && i < chars.length) out += chars[i++]!; else if (inner === '"') break; }
      continue; }
    out += optMap.get(ch) ?? ch; i++;
  }
  return out;
}

console.log("optimal alphabet (all 1 token each):", OPT.join(" "), "\n");

const ex = (n: string) =>
  readFileSync(`../examples/latin/${n}.mel`, "utf8");

const rows = ["hello", "fizzbuzz", "cipher", "enchanting-table"].map((f) => {
  const latin = ex(f);
  const lat = o200k(latin).length;
  const opt = o200k(optCode(latin)).length;
  return { file: f + ".mel", latin: lat, "OPTIMAL glyph": opt, ratio: +(opt / lat).toFixed(2) };
});
console.table(rows);

console.log("\n=== why: BPE merges whole words, any cipher is per-letter ===");
for (const w of ["say", "craft", "give", "drop", "continue", "sharpness", "unbreaking"]) {
  console.log(
    `  ${w.padEnd(11)} latin ${String(o200k(w).length).padStart(2)} tok  ·  ` +
    `optimal-glyph ${String(o200k(toOptimal(w)).length).padStart(2)} tok  (= ${w.length} letters, 1 tok each)`,
  );
}

const prose = "The quick brown fox jumps over the lazy dog.";
console.log(`\nprose: latin ${o200k(prose).length} tok  ·  optimal-glyph ${o200k(toOptimal(prose)).length} tok`);
console.log(`\nFLOOR: a letter-substitution cipher costs >= 1 token per LETTER.`);
console.log(`English averages ~${(prose.replace(/\s/g,"").length / o200k(prose).length).toFixed(1)} letters per token in BPE.`);
