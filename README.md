# MEL — Minecraft Enchantment Language

A real programming language whose canonical source form is the enchanting-table alphabet.

Not a cipher bolted onto Python. MEL has its own lexer, parser, and tree-walking interpreter.
The glyphs are an *encoding*, not a dialect: the same program runs identically written in runes
or in latin, and `mel glyph` / `mel latin` move a file between the two without changing what it does.

```
⋔∫‖("hello, world")
```

## Why this exists

A fan project, by someone who has been playing Minecraft since long before he wrote compilers.

It started as a joke. If you speak Hebrew, you have heard the one about how Hebrew looks like
Minecraft enchanting-table text — the standing gag that a wall of עברית and a wall of Standard
Galactic Alphabet are equally illegible to everyone else in the room. As a Hebrew speaker, I have
been on both ends of that joke for years.

So: if the enchanting table is its own script, why not write real code in it? Everyone who touched
this alphabet before built a translator — paste text in, runes come out. Nobody made it the actual
syntax of a language. That seemed like the more interesting version of the joke, so MEL got a real
lexer, a real parser, and a real interpreter.

The joke held up. See [FINDINGS.md](FINDINGS.md) for what happened when I stopped laughing and
started measuring — including the part where it turns out the runes cost 2-4x more tokens than
plain latin, and why no alphabet can fix that.

> Not affiliated with, endorsed by, or associated with Mojang Studios or Microsoft. Minecraft is a
> trademark of Mojang Studios. This is an unofficial fan project, built for fun, and it ships no
> Minecraft assets — the alphabet here is 26 ordinary Unicode codepoints chosen to *resemble* the
> enchanting-table glyphs.

## Quick start

```sh
bun install
bun run src/cli.ts examples/hello.mel     # run a script
bun run src/cli.ts repl                   # REPL
bun run src/cli.ts alphabet               # print the glyph table
bun test                                  # 33 integration tests
```

Optional: `bun run compile` produces a standalone `mel` binary.

## The alphabet

```
A  B  C  D  E  F  G  H  I  J  K  L  M
∫  ⅃  ¡  ≺  Ŀ  ⋯  ⊣  ⊤  ¦  ⋮  ⊹  ⊦  ⌐

N  O  P  Q  R  S  T  U  V  W  X  Y  Z
⌁  ⊓  ⁞  ⊐  ∷  ⋔  ⌙  ≃  ⊥  ∴  ⌿  ‖  ∩
```

26 single codepoints picked to resemble the enchanting-table glyphs while rendering in a plain
monospace font — no font install, no private-use area. If one fails to render on your terminal,
swap that one codepoint in `src/alphabet.ts`; nothing else in the language knows about it.

Digits, operators, and string contents stay ASCII. There is no uppercase, so **identifiers are
case-insensitive** — `sword`, `Sword`, and `⋔∴⊓∷≺` are one name.

## Transliteration

```sh
mel glyph examples/latin/fizzbuzz.mel     # latin source -> runes, strings and comments preserved
mel latin examples/fizzbuzz.mel           # runes -> latin
mel glyph --raw "protection IV"           # cipher every letter, for prose
```

The default is source-aware: it will not scramble your string literals or comments. `--raw` is the
plain text cipher, which is what you want when you are enchanting a sentence rather than a program.

## The language

```
# bindings and functions
give sharpness = 5
craft damage(base, level) {
  drop base + level * 1.25
}
say(damage(7, sharpness))

# control flow
for level in range(1, 6) {
  if level % 2 == 0 { say(level, "even") }
  else { say(level, "odd") }
}

give durability = 3
while durability > 0 {
  durability = durability - 1
  if durability == 1 { break }
}

# lists and strings
give loot = ["diamond", "lapis"]
push(loot, "book")
say(loot[2], len(loot), join(loot, ", "))
```

| word | meaning |
| --- | --- |
| `give` | bind a name |
| `craft` | define a function |
| `drop` | return a value |
| `air` | the null value |
| `say` | print |
| `if` `else` `while` `for` `in` `break` `continue` | the usual |
| `and` `or` `not` `true` `false` | the usual |

Operators: `+ - * / %`, `== != < <= > >=`, `=`, indexing `x[i]`, calls `f(a, b)`, list literals `[…]`.
Comments run from `#` to end of line.

Semantics worth knowing:

- Only `air` and `false` are falsy. `0` and `""` are truthy (Lua-ish).
- `and` / `or` short-circuit and return an operand, not a boolean.
- `+` adds numbers, concatenates lists, and stringifies when either side is a string.
- Crafts are closures; `drop` with no value, or falling off the end, yields `air`.
- Indexing is bounds-checked; there is no negative indexing.

### Standard library

`say` `len` `str` `num` `range` `push` `chars` `join` `find` `glyph` `latin`

`glyph` and `latin` are in the language itself, which is how `examples/cipher.mel` — the meme,
closed — implements the enchantment cipher *in* the enchantment language.

## The enchanting table, in MEL

`examples/enchanting-table.mel` is Minecraft's real enchanting-table algorithm written in pure MEL —
slot costs, enchantment cost with its triangular spread, weighted candidate selection, exclusion
groups, the halving continuation chance. It prints offers in runes with the latin reading underneath.

```
≺¦∫⌐⊓⌁≺ ⋔∴⊓∷≺
diamond sword  ·  15 bookshelves  ·  enchantability 10
──────────────────────────────────────────────────────
  3   ⋔⊤∫∷⁞⌁Ŀ⋔⋔ ¦¦¦  ·  ⋔∴ĿĿ⁞¦⌁⊣ Ŀ≺⊣Ŀ ¦¦¦  ·  ⊦⊓⊓⌙¦⌁⊣ ¦¦¦  ·  ⊹⌁⊓¡⊹⅃∫¡⊹ ¦¦
      30 levels  ·  sharpness iii, sweeping edge iii, looting iii, knockback ii
```

Every constant is cited in the file header ([wiki](https://minecraft.wiki/w/Enchanting_table_mechanics)
for the algorithm and tables, [enchant_simulator.py](https://github.com/SeeYou-Man/Minecraft-Enchantment-Probabilities)
for the 0.15 spread the wiki leaves unbound). Verified against the wiki's published slot min–max table
across 6 bookshelf counts — 18 of 18 bounds matched — and 48,000 offers with zero exclusion-group violations.

It is **not seed-accurate to Minecraft**: Java's `Random` multiplier overflows f64's exact-integer range
and every MEL number is an f64, so it uses Park-Miller instead. Same algorithm, same distribution,
different stream.

## Errors are values

Lex, parse, and runtime failures all come back as a `MelError` with a position, never as a thrown
exception across the public boundary:

```
run error [2:5] cannot divide by zero
  say(1/0)
      ^
```

## Layout

```
src/alphabet.ts     glyph <-> letter, the only place the mapping lives
src/lexer.ts        glyph and latin source collapse into one token stream here
src/parser.ts       recursive descent + precedence climbing
src/interpreter.ts  tree-walking evaluator
src/builtins.ts     the standard library, one flat table
src/values.ts       runtime values and scopes
src/mel.ts          public API: source in, Result out
src/cli.ts          the mel command
examples/           glyph source (canonical) + latin/ twins, proven equal by test
research/           every token measurement, reproducible with bun
FINDINGS.md         what those measurements showed — the part worth reading
```

## Not in v0.1

No maps/records, no stdin (the meme's `input()`), no modules or imports, no negative indexing,
no string interpolation, no user-defined operators. Numbers are f64 only.
