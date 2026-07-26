import { encode } from "gpt-tokenizer/model/gpt-4o";
const t = (s: string) => encode(s).length;

// Python, squeezed as hard as the language legally allows (the real opponent)
const PY = {
fizzbuzz:`def fizzbuzz(n):
 for i in range(1,n+1):
  if i%15==0:print("fizzbuzz")
  elif i%3==0:print("fizz")
  elif i%5==0:print("buzz")
  else:print(i)
fizzbuzz(15)
`,
fib:`def fib(n):
 if n<2:return n
 return fib(n-1)+fib(n-2)
print(fib(15))
`,
loot:`book=["sharpness","unbreaking","mending"]
level=[5,3,1]
marks=["i","ii","iii","iv","v"]
def roman(n):return marks[n-1]
for i in range(len(book)):print(book[i]+" "+roman(level[i]))
`,
counter:`def tally():
 xp=0
 def grant(n):
  nonlocal xp
  xp+=n
  return xp
 return grant
bar=tally()
bar(7)
bar(10)
print("xp:",bar(13))
`};

// MEL v0.2 candidate: braceless single-statement bodies, implicit return
// (last expression), 1..n range literal, elif
const V2 = {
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
loot:`give book=["sharpness","unbreaking","mending"]
give level=[5,3,1]
give marks=["i","ii","iii","iv","v"]
craft roman(n) marks[n-1]
for i in 0..<len(book) say(book[i]+" "+roman(level[i]))
`,
counter:`craft tally() {
give xp=0
craft grant(n) { xp=xp+n  xp }
grant
}
give bar=tally()
bar(7)
bar(10)
say("xp:",bar(13))
`};

const names = Object.keys(PY) as (keyof typeof PY)[];
const rows = names.map((n) => ({
  program: n,
  "py squeezed": t(PY[n]),
  "MEL v0.2": t(V2[n]),
  ratio: +(t(V2[n]) / t(PY[n])).toFixed(2),
  saved: t(PY[n]) - t(V2[n]),
}));
console.table(rows);
const p = names.reduce((a, n) => a + t(PY[n]), 0);
const m = names.reduce((a, n) => a + t(V2[n]), 0);
console.log(`TOTAL  python squeezed ${p}  ·  MEL v0.2 ${m}  ·  ratio ${(m/p).toFixed(2)}  (${(100*(1-m/p)).toFixed(0)}% fewer tokens)`);
