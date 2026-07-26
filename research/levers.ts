import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

const PY = `def fizzbuzz(n):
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

// v0: what I benchmarked (unfairly used str())
const v0 = `craft fizzbuzz(n) {
  for i in range(1, n + 1) {
    if i % 15 == 0 { say("fizzbuzz") }
    else if i % 3 == 0 { say("fizz") }
    else if i % 5 == 0 { say("buzz") }
    else { say(str(i)) }
  }
}

fizzbuzz(15)
`;
// v1: drop the needless str() — say already stringifies
const v1 = v0.replace("say(str(i))", "say(i)");
// v2: + no indentation
const v2 = v1.split("\n").map((l) => l.trimStart()).join("\n");
// v3: + no spaces around binary operators
const v3 = v2.replace(/ ([%+\-*/]|==|!=|<=|>=|<|>) /g, "$1");
// v4: + elif as one keyword
const v4 = v3.replace(/else if/g, "elif");
// v5: + drop the blank line
const v5 = v4.replace(/\n\n/g, "\n");

const rows = [
  { variant: "python (idiomatic)", tokens: t(PY), src: PY },
  { variant: "v0 MEL (my benchmark)", tokens: t(v0), src: v0 },
  { variant: "v1 + say(i) not str()", tokens: t(v1), src: v1 },
  { variant: "v2 + no indent", tokens: t(v2), src: v2 },
  { variant: "v3 + no operator spaces", tokens: t(v3), src: v3 },
  { variant: "v4 + elif keyword", tokens: t(v4), src: v4 },
  { variant: "v5 + no blank line", tokens: t(v5), src: v5 },
].map((r, _i, all) => ({
  variant: r.variant,
  tokens: r.tokens,
  "vs python": +(r.tokens / all[0]!.tokens).toFixed(2),
  saved: r.tokens - all[0]!.tokens,
}));
console.table(rows);

console.log("\nfinal v5 source:\n");
console.log(v5);
console.log("--- token stream ---");
console.log(encode(v5).map((x) => JSON.stringify(require("gpt-tokenizer/model/gpt-4o").decode([x]))).join(" "));
