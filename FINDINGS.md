# MEL — token findings

Everything measured 2026-07-26/27. Tokenizers: **o200k_base** (GPT-4o/5), cross-checked on
**cl100k_base** (GPT-4/3.5) and **llama3**. Claude's tokenizer is **not measured** — it is not
public, and `count_tokens` requires API credit the account does not have. Three families agree
on direction and magnitude; the structural arguments below are tokenizer-independent.

Reproduce: `research/` holds every script. `bun research/<script>.ts`.

## 1. Glyphs cost more, not less

The original hope was that enchantment glyphs would compress source. They do the opposite.

| file | latin | glyph | ratio |
| --- | --- | --- | --- |
| hello.mel | 19 | 38 | 2.00x |
| fizzbuzz.mel | 87 | 202 | 2.32x |
| enchanting-table.mel | 1887 | 4927 | 2.61x |
| cipher.mel | 217 | 742 | 3.42x |
| plain English prose | 20 | 138 | 6.90x |

Holds across all three tokenizer families (2.0x–4.1x). Rare codepoints have no BPE merges, so
they fall back to per-byte tokens at 3 UTF-8 bytes each — about 2 tokens per glyph.

## 2. A better alphabet does not fix it

Built a theoretically optimal alphabet where every glyph is exactly 1 token. Still loses:
1.42x–2.11x. The reason is structural, not a matter of codepoint choice:

```
continue     latin 1 tok  ·  optimal-glyph  8 tok  (8 letters, 1 tok each)
sharpness    latin 2 tok  ·  optimal-glyph  9 tok
```

**BPE merges whole words. Any letter-substitution cipher is one token per letter.** English
averages ~3.6 letters per token, so a per-letter encoding is ~3.6x worse by construction.

## 3. There is no cheap rune

Exhaustive scan of every BMP codepoint, asking which are single-token in o200k:

| Unicode block | single-token |
| --- | --- |
| Latin-1 Supplement | 95 / 96 |
| Cyrillic | 122 / 256 |
| Greek | 63 / 144 |
| Geometric Shapes | 17 / 96 |
| Mathematical Operators | 11 / 256 |
| **Misc Technical** (MEL's alphabet lives here) | **0 / 256** |
| **Runic** (the actual Unicode block) | **0 / 89** |

Cheap and rune-looking are mutually exclusive at the codepoint level. This is a property of the
tokenizer, not a design choice that can be optimized around.

## 4. Shortening keywords saves nothing

Every MEL keyword is already exactly 1 token. `craft` and `f` cost the same. Only *eliminating*
tokens wins — which is what the v0.2 proposal below does.

## 5. v0.2 syntax does beat Python — on paper

Four changes: braceless single-statement bodies, implicit return (last expression), `1..n` range
literals, `elif`. Measured over 4 benchmark programs:

| variant | tokens | vs idiomatic py | vs squeezed py |
| --- | --- | --- | --- |
| Python idiomatic | 246 | 1.00 | 1.24 |
| Python squeezed (still runs) | 199 | 0.81 | 1.00 |
| MEL v0.1 (shipped) | 264 | 1.07 | 1.33 |
| **MEL v0.2 (proposed)** | **188** | **0.76** | **0.94** |
| MEL v0.1 glyph (letter-level) | 715 | 2.91 | 3.59 |

**Known bias:** v0.2 was designed *after* looking at these benchmarks, and both sides of every
comparison were written by the same author. This is a promising measurement, not proof. Real
proof needs held-out programs written by a third party, with both sides verified to run and
produce identical output. v0.2 was never implemented, so its side is prototype strings.

## 6. The finding that ends it

To use MEL with a model you must first teach it MEL. Python is free — the model already knows it.

- Minimal MEL v0.2 spec: **209 tokens**, paid once per conversation
- Measured saving: **14.5 tokens per program**
- **Break-even: 15 programs in a single conversation**

| programs | Python | MEL v0.2 | |
| --- | --- | --- | --- |
| 1 | 62 | 256 | +316% worse |
| 5 | 308 | 444 | +44% worse |
| 10 | 615 | 679 | +10% worse |
| 20 | 1230 | 1149 | −7% better |
| 100 | 6150 | 4909 | −20% better |

And that assumes the model writes correct MEL first try. It won't — MEL is in no training set —
and every retry costs a full program.

**In a realistic AI conversation, MEL does not save tokens.**

## What this generalizes to

Incumbent languages have a structural moat unrelated to their design. Python is free to use with
a model because the model already knows it; any new language pays a per-conversation teaching tax
that Python does not. Escaping the tax requires already being in the training data, which
requires already being popular. You cannot out-design your way past that.

The same arithmetic kills every "compress my prompt with symbols/emoji/unicode" scheme: rare
codepoints have no merges, so they cost more than the words they replace.

## Not tested

- Claude's tokenizer (no API credit)
- Whether a model can actually *write* correct MEL — the local-model experiment was never run.
  If a model writes broken MEL a meaningful fraction of the time, every number above is moot.
