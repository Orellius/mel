import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

const V2: Record<string,string> = {
fizzbuzz:`craft fizzbuzz(n)\nfor i in 1..n\nif i%15==0 say("fizzbuzz")\nelif i%3==0 say("fizz")\nelif i%5==0 say("buzz")\nelse say(i)\nfizzbuzz(15)\n`,
fib:`craft fib(n) if n<2 n else fib(n-1)+fib(n-2)\nsay(fib(15))\n`,
loot:`give book=["sharpness","unbreaking","mending"]\ngive level=[5,3,1]\ngive marks=["i","ii","iii","iv","v"]\ncraft roman(n) marks[n-1]\nfor i in 0..<len(book) say(book[i]+" "+roman(level[i]))\n`,
counter:`craft tally() {\ngive xp=0\ncraft grant(n) { xp=xp+n  xp }\ngrant\n}\ngive bar=tally()\nbar(7)\nbar(10)\nsay("xp:",bar(13))\n`};

const PY_IDIOM: Record<string,number> = { fizzbuzz:79, fib:36, loot:77, counter:54 };
const PY_SQUEEZED: Record<string,number> = { fizzbuzz:66, fib:28, loot:57, counter:48 };

const KW = ["craft","for","in","if","elif","else","say","give","len"];
const swap = (m: Map<string,string>) => (s: string) =>
  s.replace(/"[^"]*"|\b[a-z]+\b/g, (x) => x.startsWith('"') ? x : (m.get(x) ?? x));
const A = new Map(KW.map((k,i)=>[k,"¡¢£¤¥¦§¨©".charAt(i)]));                 // Latin-1, 1 tok
const B = new Map(KW.map((k,i)=>[k,["⌐","⊐","⊣","⊤","⋔","⌙","≃","∷","⊦"][i]!])); // runic, 2 tok

const names = Object.keys(V2);
const sum = (f:(n:string)=>number)=>names.reduce((a,n)=>a+f(n),0);
const totIdiom = sum(n=>PY_IDIOM[n]!), totSq = sum(n=>PY_SQUEEZED[n]!);

const variants: Array<[string,(s:string)=>string]> = [
  ["MEL v0.2 latin", (s)=>s],
  ["A: Latin-1 word-glyphs", swap(A)],
  ["B: runic word-glyphs", swap(B)],
];
console.table(variants.map(([label,f])=>{
  const tot = sum(n=>t(f(V2[n]!)));
  return { variant: label, tokens: tot,
    "vs idiomatic py": +(tot/totIdiom).toFixed(2),
    "vs squeezed py": +(tot/totSq).toFixed(2) };
}));
console.log(`(python: idiomatic ${totIdiom}, squeezed ${totSq})\n`);
console.log("option B, what it looks like:\n");
console.log(swap(B)(V2.fizzbuzz!).split("\n").map(l=>"    "+l).join("\n"));
console.log("\noption A, what it looks like:\n");
console.log(swap(A)(V2.fizzbuzz!).split("\n").map(l=>"    "+l).join("\n"));
