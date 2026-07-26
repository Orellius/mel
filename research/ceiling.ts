import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

const PY_TOTAL = 199; // squeezed python, 4 programs

// v0.3: v0.2 + bare assignment (no `give`) + iterate lists directly
const V3 = {
fizzbuzz:`craft fizzbuzz(n)
for i in 1..n
if i%15==0 say("fizzbuzz")
elif i%3==0 say("fizz")
elif i%5==0 say("buzz")
else say(i)
fizzbuzz(15)
`,
fib:`craft fib(n) if n<2 n else fib(n-1)+fib(n-2)
say(fib(15))
`,
loot:`book=["sharpness","unbreaking","mending"]
level=[5,3,1]
marks=["i","ii","iii","iv","v"]
craft roman(n) marks[n-1]
for i in 0..<len(book) say(book[i]+" "+roman(level[i]))
`,
counter:`craft tally() {
xp=0
craft grant(n) { xp=xp+n  xp }
grant
}
bar=tally()
bar(7)
bar(10)
say("xp:",bar(13))
`};

const names = Object.keys(V3) as (keyof typeof V3)[];
const PY: Record<string, number> = { fizzbuzz: 66, fib: 28, loot: 57, counter: 48 };
const rows = names.map((n) => ({
  program: n, "py squeezed": PY[n], "MEL v0.3": t(V3[n]),
  ratio: +(t(V3[n]) / PY[n]!).toFixed(2), saved: PY[n]! - t(V3[n]),
}));
console.table(rows);
const m = names.reduce((a, n) => a + t(V3[n]), 0);
console.log(`TOTAL  python ${PY_TOTAL}  ·  MEL v0.3 ${m}  ·  ratio ${(m/PY_TOTAL).toFixed(2)}  (${(100*(1-m/PY_TOTAL)).toFixed(0)}% fewer)`);

// And the payoff question: does the GLYPH form hold parity at word level?
console.log("\n=== glyph form at word level (the aesthetic, priced) ===");
const singles: string[] = [];
for (let cp = 0xa0; cp <= 0xffff; cp++) {
  if (cp >= 0xd800 && cp <= 0xdfff) continue;
  const ch = String.fromCodePoint(cp);
  if (encode(ch).length === 1 && /[\p{S}\p{P}]/u.test(ch) && !/\p{ASCII}/u.test(ch)) singles.push(ch);
}
const kw = ["craft","for","in","if","elif","else","say","len"];
const map = new Map(kw.map((k, i) => [k, singles[i]!]));
const glyphify = (s: string) => s.replace(/"[^"]*"|\b[a-z]+\b/g, (m) => m.startsWith('"') ? m : (map.get(m) ?? m));
const g = names.reduce((a, n) => a + t(glyphify(V3[n])), 0);
console.log(`  latin v0.3 ${m}  ·  glyph v0.3 ${g}  ·  ratio ${(g/m).toFixed(2)}`);
console.log(`  glyph MEL v0.3 vs squeezed python: ${(g/PY_TOTAL).toFixed(2)}x`);
console.log("\n  sample:\n");
console.log(glyphify(V3.fizzbuzz).split("\n").map(l=>"    "+l).join("\n"));
