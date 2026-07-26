import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

// Which Unicode blocks contain SINGLE-TOKEN codepoints?
const blocks: Array<[string, number, number]> = [
  ["Latin-1 Supplement", 0x00a0, 0x00ff],
  ["Latin Extended-A", 0x0100, 0x017f],
  ["Greek", 0x0370, 0x03ff],
  ["Cyrillic", 0x0400, 0x04ff],
  ["General Punctuation", 0x2000, 0x206f],
  ["Letterlike Symbols", 0x2100, 0x214f],
  ["Arrows", 0x2190, 0x21ff],
  ["Mathematical Operators", 0x2200, 0x22ff],
  ["Misc Technical (SGA-ish)", 0x2300, 0x23ff],
  ["Box Drawing", 0x2500, 0x257f],
  ["Block Elements", 0x2580, 0x259f],
  ["Geometric Shapes", 0x25a0, 0x25ff],
  ["Misc Symbols", 0x2600, 0x26ff],
  ["Dingbats", 0x2700, 0x27bf],
  ["Runic (actual)", 0x16a0, 0x16f8],
  ["CJK", 0x4e00, 0x4e80],
];

console.log("single-token codepoints per Unicode block (o200k):\n");
for (const [name, lo, hi] of blocks) {
  let one = 0, total = 0;
  const samples: string[] = [];
  for (let cp = lo; cp <= hi; cp++) {
    const ch = String.fromCodePoint(cp);
    total++;
    if (t(ch) === 1) { one++; if (samples.length < 14) samples.push(ch); }
  }
  console.log(`  ${name.padEnd(26)} ${String(one).padStart(4)}/${String(total).padEnd(4)} single-token   ${samples.join(" ")}`);
}

console.log("\n=== price the two honest options for fizzbuzz ===");
const base = `craft fizzbuzz(n)
for i in 1..n
if i%15==0 say("fizzbuzz")
elif i%3==0 say("fizz")
elif i%5==0 say("buzz")
else say(i)
fizzbuzz(15)
`;
const kw = ["craft","for","in","if","elif","else","say"];
const swap = (m: Map<string,string>) => (s: string) =>
  s.replace(/"[^"]*"|\b[a-z]+\b/g, (x) => x.startsWith('"') ? x : (m.get(x) ?? x));

// A: cheap Latin-1 punctuation (1 token each) — doesn't look runic
const cheap = new Map(kw.map((k,i)=>[k,"¡¢£¤¥¦§".charAt(i)]));
// B: actual SGA-style runes at word level (2 tokens each) — looks right
const runes = new Map(kw.map((k,i)=>[k,"¡∷∫⋯⌙⊤⋔".charAt(i)]));
const runeGlyphs = ["⌐","⊐","⊣","⊤","⋔","⌙","≃"];
const runic = new Map(kw.map((k,i)=>[k,runeGlyphs[i]!]));

console.log(`  latin v0.2              ${t(base)} tok`);
console.log(`  A: Latin-1 word-glyphs  ${t(swap(cheap)(base))} tok   ${swap(cheap)(base).split("\n")[2]}`);
console.log(`  B: RUNIC word-glyphs    ${t(swap(runic)(base))} tok   ${swap(runic)(base).split("\n")[2]}`);
console.log(`\n  python squeezed         66 tok`);
console.log(`  → A vs python ${(t(swap(cheap)(base))/66).toFixed(2)}x   ·   B vs python ${(t(swap(runic)(base))/66).toFixed(2)}x`);
