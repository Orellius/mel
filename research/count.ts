import { readFileSync } from "node:fs";
import { encode as o200k } from "gpt-tokenizer/model/gpt-4o";
import { encode as cl100k } from "gpt-tokenizer/model/gpt-4";

const names = ["fizzbuzz", "fib", "loot", "counter"];
const rows = names.map((n) => {
  const py = readFileSync(`${n}.py`, "utf8");
  const mel = readFileSync(`${n}.mel`, "utf8");
  return {
    program: n,
    "python o200k": o200k(py).length,
    "MEL o200k": o200k(mel).length,
    "MEL vs py": +(o200k(mel).length / o200k(py).length).toFixed(2),
    "python cl100k": cl100k(py).length,
    "MEL cl100k": cl100k(mel).length,
  };
});
console.table(rows);
const pyTot = names.reduce((a, n) => a + o200k(readFileSync(`${n}.py`, "utf8")).length, 0);
const melTot = names.reduce((a, n) => a + o200k(readFileSync(`${n}.mel`, "utf8")).length, 0);
console.log(`TOTAL  python ${pyTot}  ·  MEL ${melTot}  ·  ratio ${(melTot / pyTot).toFixed(2)}`);
