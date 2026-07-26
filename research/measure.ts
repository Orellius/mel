import { readFileSync } from "node:fs";
import { encode } from "gpt-tokenizer/model/gpt-4o";
import { toGlyph, toGlyphCode } from "../src/alphabet.ts";

const bytes = (s: string) => new TextEncoder().encode(s).length;
const row = (label: string, latin: string, glyph: string) => {
  const lt = encode(latin).length;
  const gt = encode(glyph).length;
  return {
    label,
    latin_tokens: lt,
    glyph_tokens: gt,
    ratio: +(gt / lt).toFixed(2),
    latin_bytes: bytes(latin),
    glyph_bytes: bytes(glyph),
    byte_ratio: +(bytes(glyph) / bytes(latin)).toFixed(2),
  };
};

const ex = (n: string) =>
  readFileSync(`../examples/latin/${n}.mel`, "utf8");

const rows = [
  row("hello.mel", ex("hello"), toGlyphCode(ex("hello"))),
  row("fizzbuzz.mel", ex("fizzbuzz"), toGlyphCode(ex("fizzbuzz"))),
  row("cipher.mel", ex("cipher"), toGlyphCode(ex("cipher"))),
  row("enchanting-table.mel", ex("enchanting-table"), toGlyphCode(ex("enchanting-table"))),
];

const prose =
  "The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.";
rows.push(row("plain English (control)", prose, toGlyph(prose)));

console.table(rows);

// what does a single keyword actually cost?
console.log("\nper-token breakdown of common MEL keywords (gpt-4o / o200k_base):");
for (const w of ["say", "craft", "give", "drop", "sharpness"]) {
  console.log(
    `  ${w.padEnd(10)} latin ${String(encode(w).length).padStart(2)} tok   ` +
      `glyph ${String(encode(toGlyph(w)).length).padStart(3)} tok   ${toGlyph(w)}`,
  );
}
