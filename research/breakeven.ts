import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

// The minimum you must put in a system prompt for a model to write correct MEL v0.2.
// Deliberately terse — no examples beyond one, no prose padding.
const SPEC = `You write MEL, not Python. MEL syntax:
give x=5            bind a name
craft f(a,b) expr   define; last expression is the return value
drop v              early return
say(v)              print; stringifies anything
if c stmt / elif c stmt / else stmt
for i in 1..n       inclusive range; 0..<n exclusive
while c stmt
[1,2,3] lists, x[i] index, len(x), range(a,b,step)
push(l,v) chars(s) join(l,sep) find(l,v) str(v) num(s)
air is null. Only air and false are falsy.
Braces {} only for multi-statement bodies.
Operators: + - * / % == != < <= > >= and or not
Example:
craft fizzbuzz(n)
for i in 1..n
if i%15==0 say("fizzbuzz")
elif i%3==0 say("fizz")
else say(i)
`;

const specCost = t(SPEC);
const savedPerProgram = (246 - 188) / 4;   // measured: 4 programs, idiomatic py vs MEL v0.2

console.log(`MEL v0.2 spec (minimal):        ${specCost} tokens, paid once per conversation`);
console.log(`Measured saving per program:    ${savedPerProgram.toFixed(1)} tokens (avg of the 4 benchmarks)`);
console.log(`\nBREAK-EVEN: ${Math.ceil(specCost / savedPerProgram)} programs in one conversation before MEL is ahead.\n`);

for (const n of [1, 5, 10, 20, 40, 100]) {
  const py = 246 / 4 * n;
  const mel = specCost + (188 / 4) * n;
  const d = ((mel - py) / py) * 100;
  console.log(
    `  ${String(n).padStart(3)} programs   python ${String(Math.round(py)).padStart(5)}   ` +
    `MEL ${String(Math.round(mel)).padStart(5)}   ${d > 0 ? "+" : ""}${d.toFixed(0)}% ${d > 0 ? "WORSE" : "better"}`,
  );
}

// and the output side: the model must also EMIT MEL, which it does worse than python
console.log(`\nnote: this counts input only. It assumes the model writes correct MEL`);
console.log(`first time. Every retry costs a full program's tokens and pushes break-even further out.`);
