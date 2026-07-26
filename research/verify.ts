import { readFileSync } from "node:fs";
import { encode } from "gpt-tokenizer/model/gpt-4o";
import { toGlyphCode } from "../src/alphabet.ts";
const t = (s: string) => encode(s).length;

// 1. MEL v0.1 letter-level glyph total for the 4 benchmarks
const names = ["fizzbuzz","fib","loot","counter"];
const glyphTotal = names.reduce((a,n)=>a+t(toGlyphCode(readFileSync(`${n}.mel`,"utf8"))),0);
const latinTotal = names.reduce((a,n)=>a+t(readFileSync(`${n}.mel`,"utf8")),0);
console.log(`MEL v0.1 latin ${latinTotal}  ·  letter-level glyph ${glyphTotal}`);
console.log(`  vs idiomatic py (246): ${(glyphTotal/246).toFixed(2)}x`);
console.log(`  vs squeezed  py (199): ${(glyphTotal/199).toFixed(2)}x`);

// 2. isolate each lever cleanly, one at a time, from the same squeezed base
const base = `craft fizzbuzz(n) {
for i in range(1,n+1) {
if i%15==0 { say("fizzbuzz") }
else if i%3==0 { say("fizz") }
else if i%5==0 { say("buzz") }
else { say(i) }
}
}
fizzbuzz(15)
`;
const braceless = base.replace(/\{ (say\([^)]*\)) \}/g, "$1");
const elif = base.replace(/else if/g, "elif");
const range = base.replace("range(1,n+1)", "1..n");

const fibOld = `craft fib(n) {\nif n<2 { drop n }\ndrop fib(n-1)+fib(n-2)\n}\nsay(fib(15))\n`;
const fibNew = `craft fib(n) if n<2 n else fib(n-1)+fib(n-2)\nsay(fib(15))\n`;

console.log(`\nlever deltas, each isolated from the same base (${t(base)} tok):`);
console.log(`  braceless bodies   ${t(base)} -> ${t(braceless)}   ${t(braceless)-t(base)}`);
console.log(`  elif               ${t(base)} -> ${t(elif)}   ${t(elif)-t(base)}`);
console.log(`  range literal      ${t(base)} -> ${t(range)}   ${t(range)-t(base)}`);
console.log(`  implicit return    ${t(fibOld)} -> ${t(fibNew)}   ${t(fibNew)-t(fibOld)}  (fib)`);
