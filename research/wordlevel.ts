import { readFileSync } from "node:fs";
import { encode as o200k } from "gpt-tokenizer/model/gpt-4o";
import { KEYWORDS } from "../src/lexer.ts";

const singles: string[] = [];
for (let cp = 0xa0; cp <= 0xffff; cp++) {
  if (cp >= 0xd800 && cp <= 0xdfff) continue;
  const ch = String.fromCodePoint(cp);
  if (o200k(ch).length === 1 && /[\p{S}\p{P}]/u.test(ch) && !/\p{ASCII}/u.test(ch)) singles.push(ch);
}

// one single-token glyph per KEYWORD (word-level, not letter-level)
const kws = [...KEYWORDS];
const wordMap = new Map(kws.map((k, i) => [k, singles[i]!]));

const ex = (n: string) =>
  readFileSync(`../examples/latin/${n}.mel`, "utf8");

// replace whole keywords only, outside strings/comments
function wordCode(src: string): string {
  return src.split("\n").map((line) => {
    const hash = line.indexOf("#");
    const code = hash >= 0 ? line.slice(0, hash) : line;
    const rest = hash >= 0 ? line.slice(hash) : "";
    const swapped = code.replace(/"[^"]*"|\b[a-z]+\b/g, (m) =>
      m.startsWith('"') ? m : (wordMap.get(m) ?? m));
    return swapped + rest;
  }).join("\n");
}

console.log("keyword glyphs:", kws.map((k) => `${k}=${wordMap.get(k)}`).join(" "), "\n");

const rows = ["hello", "fizzbuzz", "cipher", "enchanting-table"].map((f) => {
  const latin = ex(f);
  const lat = o200k(latin).length;
  const word = o200k(wordCode(latin)).length;
  return { file: f + ".mel", latin: lat, "word-level glyph": word,
           ratio: +(word / lat).toFixed(2), delta: word - lat };
});
console.table(rows);

console.log("\nper-keyword:");
for (const k of kws) {
  const l = o200k(k).length, g = o200k(wordMap.get(k)!).length;
  console.log(`  ${k.padEnd(9)} latin ${l} → glyph ${g}  ${g < l ? "SAVES" : g === l ? "parity" : "worse"}`);
}
