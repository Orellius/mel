# research

Every token measurement behind FINDINGS.md. Run with `bun <script>.ts` from this directory
(needs `gpt-tokenizer`, `llama3-tokenizer-js`; `claude.ts` additionally needs API credit).

| script | what it measures |
| --- | --- |
| `measure.ts` | glyph vs latin, the original result |
| `deep.ts` | cross-family check (o200k / cl100k / llama3) + per-glyph cost + single-token scan |
| `optimal.ts` | theoretically best 1-token alphabet — still loses |
| `wordlevel.ts` | one glyph per keyword — parity at best |
| `runic.ts` | Unicode block scan: which blocks contain single-token codepoints |
| `count.ts` | MEL v0.1 vs Python baseline |
| `profile.ts` | where the token budget actually goes |
| `levers.ts` | each formatting lever isolated |
| `fair.ts` | the fairness test — Python squeezed as hard as legal |
| `v2.ts` / `ceiling.ts` / `final.ts` | v0.2 prototype vs Python |
| `verify.ts` | re-verification of figures quoted in FINDINGS.md |
| `breakeven.ts` | **the one that ends it** — spec overhead vs per-program saving |
| `claude.ts` | Claude tokenizer — written, never ran (no API credit) |

`benchmarks/` holds the four programs in both Python and MEL.

> Note: the `bench`-derived scripts read benchmark files from the current directory —
> run them from inside `benchmarks/`, or copy the `.py`/`.mel` files up one level first.
