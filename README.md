<div align="center">

<img src="assets/banner.svg" alt="MEL — Minecraft Enchantment Language" width="820">

**A programming language whose canonical source form is the Minecraft enchanting-table alphabet.**

[![license](https://img.shields.io/badge/license-MIT-a98bff?style=flat-square)](LICENSE)
[![tests](https://img.shields.io/badge/tests-33%20passing-5ad19a?style=flat-square)](test/mel.test.ts)
[![dependencies](https://img.shields.io/badge/runtime%20deps-0-5ad19a?style=flat-square)](package.json)
[![runtime](https://img.shields.io/badge/runtime-Bun-f0f0f0?style=flat-square)](https://bun.sh)
[![status](https://img.shields.io/badge/status-archived-8a7fa6?style=flat-square)](#status)

[Quick start](#quick-start) · [Alphabet](#the-alphabet) · [Language](#the-language) · [Findings](FINDINGS.md) · [Why](#why-this-exists)

</div>

---


> [!CAUTION]
> **Unofficial fan project. Not affiliated with, endorsed by, sponsored by, or associated with
> Mojang Studios, Microsoft, or Minecraft in any way.** Minecraft is a trademark of Mojang Studios.
> This repository ships **no Minecraft assets, code, or content** — the alphabet is 26 ordinary
> Unicode codepoints chosen to *resemble* the enchanting-table glyphs, and the enchanting algorithm
> is reimplemented from public documentation.


```
⋔∫‖("hello, world")
```

Not a cipher bolted onto Python. MEL has its own lexer, parser, and tree-walking interpreter.
The glyphs are an **encoding, not a dialect** — the same program runs identically in runes or in
latin, and `mel glyph` / `mel latin` move a file between the two without changing what it does.

> [!NOTE]
> **Archived, and honest about it.** MEL works and is fully tested, but it is finished, not
> maintained. The most interesting thing here is [**FINDINGS.md**](FINDINGS.md) — what happened
> when the premise got measured instead of assumed.

## Why this exists

A fan project, by someone who has been playing Minecraft since long before he wrote compilers.

It started as a joke. If you speak Hebrew you have heard the one about how Hebrew looks like
Minecraft enchanting-table text — the standing gag that a wall of עברית and a wall of Standard
Galactic Alphabet are equally illegible to everyone else in the room. As a Hebrew speaker I have
been on both ends of that joke for years.

So: if the enchanting table is its own script, why not write real code in it? Everyone who touched
this alphabet before built a *translator* — paste text in, runes come out. Nobody made it the
*syntax* of a language. That seemed like the more interesting version of the joke.

> [!CAUTION]
> **Unofficial fan project. Not affiliated with, endorsed by, sponsored by, or associated with
> Mojang Studios, Microsoft, or Minecraft in any way.** Minecraft is a trademark of Mojang Studios.
> This repository ships **no Minecraft assets, code, or content** — the alphabet is 26 ordinary
> Unicode codepoints chosen to *resemble* the enchanting-table glyphs, and the enchanting algorithm
> is reimplemented from public documentation.

## Quick start

```sh
bun install
bun run src/cli.ts examples/hello.mel     # run a script
bun run src/cli.ts repl                   # REPL
bun run src/cli.ts alphabet               # print the glyph table
bun test                                  # 33 integration tests
```

`bun run compile` produces a standalone `mel` binary with no Bun required to run it.

## The alphabet

```
A  B  C  D  E  F  G  H  I  J  K  L  M
∫  ⅃  ¡  ≺  Ŀ  ⋯  ⊣  ⊤  ¦  ⋮  ⊹  ⊦  ⌐

N  O  P  Q  R  S  T  U  V  W  X  Y  Z
⌁  ⊓  ⁞  ⊐  ∷  ⋔  ⌙  ≃  ⊥  ∴  ⌿  ‖  ∩
```

26 single codepoints chosen to resemble the enchanting-table glyphs while rendering in a plain
monospace font — no font install, no private-use area. If one fails to render on your terminal,
swap that codepoint in `src/alphabet.ts`; nothing else in the language knows what a glyph looks like.

Digits, operators and string contents stay ASCII. There is no uppercase, so **identifiers are
case-insensitive** — `sword`, `Sword` and `⋔∴⊓∷≺` are one name.

### Transliteration

```sh
mel glyph examples/latin/fizzbuzz.mel   # latin -> runes, strings and comments preserved
mel latin examples/fizzbuzz.mel         # runes -> latin
mel glyph --raw "protection IV"         # cipher every letter, for prose
```

The default is **source-aware**: it will not scramble string literals or comments. `--raw` is the
plain cipher, for enchanting a sentence rather than a program.

## The language

```python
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

# lists and strings
give loot = ["diamond", "lapis"]
push(loot, "book")
say(loot[2], len(loot), join(loot, ", "))
```

| keyword | meaning |
| :-- | :-- |
| `give` | bind a name |
| `craft` | define a function |
| `drop` | return a value |
| `say` | print (stringifies anything) |
| `air` | the null value |
| `if` `else` `while` `for` `in` `break` `continue` | the usual |
| `and` `or` `not` `true` `false` | the usual |

<details>
<summary><b>Semantics worth knowing</b></summary>

<br>

- Only `air` and `false` are falsy. `0` and `""` are truthy (Lua-ish).
- `and` / `or` short-circuit and return an **operand**, not a boolean.
- `+` adds numbers, concatenates lists, and stringifies when either side is a string.
- Crafts are closures. `drop` with no value, or falling off the end, yields `air`.
- Indexing is bounds-checked. There is no negative indexing.
- Operators: `+ - * / %`, `== != < <= > >=`, `=`, indexing `x[i]`, calls `f(a, b)`, lists `[…]`.
- Comments run from `#` to end of line.

**Standard library** — `say` `len` `str` `num` `range` `push` `chars` `join` `find` `glyph` `latin`

`glyph` and `latin` are in the language itself, which is how [`examples/cipher.mel`](examples/cipher.mel)
implements the enchantment cipher *in* the enchantment language.

</details>

## The enchanting table, in MEL

[`examples/enchanting-table.mel`](examples/latin/enchanting-table.mel) is Minecraft's real
enchanting-table algorithm written in pure MEL — slot costs, enchantment cost with its triangular
spread, weighted candidate selection, exclusion groups, the halving continuation chance.

```
≺¦∫⌐⊓⌁≺ ⋔∴⊓∷≺
diamond sword  ·  15 bookshelves  ·  enchantability 10
──────────────────────────────────────────────────────
  3   ⋔⊤∫∷⁞⌁Ŀ⋔⋔ ¦¦¦  ·  ⋔∴ĿĿ⁞¦⌁⊣ Ŀ≺⊣Ŀ ¦¦¦  ·  ⊦⊓⊓⌙¦⌁⊣ ¦¦¦  ·  ⊹⌁⊓¡⊹⅃∫¡⊹ ¦¦
      30 levels  ·  sharpness iii, sweeping edge iii, looting iii, knockback ii
```

Every constant is cited in the file header. Verified against the wiki's published slot min–max
table across 6 bookshelf counts — **18 of 18 bounds matched** — and 48,000 offers with zero
exclusion-group violations.

> [!IMPORTANT]
> **Not seed-accurate to Minecraft.** Java's `Random` multiplier overflows f64's exact-integer
> range and every MEL number is an f64, so it uses Park-Miller instead. Same algorithm, same
> distribution, different stream.

Sources: [minecraft.wiki](https://minecraft.wiki/w/Enchanting_table_mechanics) for the algorithm
and tables; [`enchant_simulator.py`](https://github.com/SeeYou-Man/Minecraft-Enchantment-Probabilities)
for the 0.15 spread the wiki leaves unbound.

## What the measurements showed

The premise was that runes might *compress* source. They do the opposite, and chasing that produced
the only part of this repo with a result worth keeping.

| claim | verdict |
| :-- | :-- |
| Glyphs save tokens | **No — 2.0–4.1x worse**, across three tokenizer families |
| A better alphabet would fix it | **No — 1.4–2.1x** even with a perfect 1-token alphabet |
| Pick runier codepoints | **Impossible — 0 of 256** Misc Technical and **0 of 89** Runic are single-token |
| Shorter keywords help | **No — every keyword is already 1 token** |
| A denser syntax beats Python | **Yes, 0.76x** — but the spec costs 209 tokens per conversation |
| So it saves tokens in practice | **No — break-even is 15 programs in one conversation** |

Full write-up, method and known biases: [**FINDINGS.md**](FINDINGS.md).
Every number reproduces with `bun research/<script>.ts`.

## Errors are values

Lex, parse and runtime failures all return a positioned `MelError` — never a thrown exception
across the public boundary.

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
research/           every token measurement, reproducible
FINDINGS.md         what those measurements showed
```

## Status

Archived at v0.1. It works, it is tested, and it is done.

Not implemented: maps/records, stdin, modules, negative indexing, string interpolation,
user-defined operators. Numbers are f64 only. A denser **v0.2** syntax was designed and measured
but never built — see [FINDINGS.md §5](FINDINGS.md).

---

<div align="center">
<sub>

An unofficial Minecraft fan project · MIT licensed · not affiliated with Mojang Studios or Microsoft

</sub>
</div>
