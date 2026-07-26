import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

const pyIdiomatic = `def fizzbuzz(n):
    for i in range(1, n + 1):
        if i % 15 == 0:
            print("fizzbuzz")
        elif i % 3 == 0:
            print("fizz")
        elif i % 5 == 0:
            print("buzz")
        else:
            print(i)

fizzbuzz(15)
`;
// Python squeezed as hard as the language allows: 1-space indent, no operator
// spaces, same-line bodies after the colon. Still valid, still runs.
const pySqueezed = `def fizzbuzz(n):
 for i in range(1,n+1):
  if i%15==0:print("fizzbuzz")
  elif i%3==0:print("fizz")
  elif i%5==0:print("buzz")
  else:print(i)
fizzbuzz(15)
`;
const melSqueezed = `craft fizzbuzz(n) {
for i in range(1,n+1) {
if i%15==0 { say("fizzbuzz") }
elif i%3==0 { say("fizz") }
elif i%5==0 { say("buzz") }
else { say(i) }
}
}
fizzbuzz(15)
`;
// MEL if blocks could drop braces for single statements (design option)
const melNoBrace = `craft fizzbuzz(n) {
for i in range(1,n+1) {
if i%15==0 say("fizzbuzz")
elif i%3==0 say("fizz")
elif i%5==0 say("buzz")
else say(i)
}
}
fizzbuzz(15)
`;

console.table([
  { variant: "python idiomatic", tokens: t(pyIdiomatic) },
  { variant: "python squeezed (legal)", tokens: t(pySqueezed) },
  { variant: "MEL squeezed", tokens: t(melSqueezed) },
  { variant: "MEL + braceless single-stmt", tokens: t(melNoBrace) },
].map((r, _i, a) => ({ ...r, "vs py idiomatic": +(r.tokens / a[0]!.tokens).toFixed(2),
                        "vs py squeezed": +(r.tokens / a[1]!.tokens).toFixed(2) })));

console.log("\nVERDICT:");
console.log(`  MEL squeezed vs python SQUEEZED: ${(t(melSqueezed)/t(pySqueezed)).toFixed(2)}x`);
console.log(`  MEL braceless vs python squeezed: ${(t(melNoBrace)/t(pySqueezed)).toFixed(2)}x`);
