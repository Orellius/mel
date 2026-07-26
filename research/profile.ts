import { readFileSync } from "node:fs";
import { encode, decode } from "gpt-tokenizer/model/gpt-4o";

const src = readFileSync("fizzbuzz.mel", "utf8");
const toks = encode(src).map((t) => decode([t]));

console.log("MEL fizzbuzz.mel — every token:\n");
console.log(toks.map((t) => JSON.stringify(t)).join(" "));

// bucket the spend
const bucket = (t: string) =>
  /^\s+$/.test(t) ? "whitespace/indent"
  : /^[{}()\[\],]+$/.test(t) ? "punctuation"
  : /^\s*[{}()\[\],]+$/.test(t) ? "punctuation(+space)"
  : "content";

const spend: Record<string, number> = {};
for (const t of toks) spend[bucket(t)] = (spend[bucket(t)] ?? 0) + 1;
console.log("\nwhere the budget goes:");
for (const [k, v] of Object.entries(spend).sort((a, b) => b[1] - a[1]))
  console.log(`  ${k.padEnd(20)} ${String(v).padStart(3)}  ${((v / toks.length) * 100).toFixed(0)}%`);
console.log(`  ${"TOTAL".padEnd(20)} ${toks.length}`);

const py = readFileSync("fizzbuzz.py", "utf8");
const ptoks = encode(py).map((t) => decode([t]));
const pspend: Record<string, number> = {};
for (const t of ptoks) pspend[bucket(t)] = (pspend[bucket(t)] ?? 0) + 1;
console.log("\npython fizzbuzz.py for comparison:");
for (const [k, v] of Object.entries(pspend).sort((a, b) => b[1] - a[1]))
  console.log(`  ${k.padEnd(20)} ${String(v).padStart(3)}  ${((v / ptoks.length) * 100).toFixed(0)}%`);
console.log(`  ${"TOTAL".padEnd(20)} ${ptoks.length}`);
