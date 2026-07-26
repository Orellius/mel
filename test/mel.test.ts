// Integration tests against MEL's public interface — source in, output or MelError out.
// Nothing here reaches into the lexer/parser/interpreter directly: if a refactor keeps
// these green, the language is unchanged.
// The load-bearing one is "glyph source and latin source are the same program".

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { GLYPHS, LETTERS, toGlyph, toGlyphCode, toLatin } from "../src/alphabet.ts";
import { run, type MelError } from "../src/mel.ts";

function attempt(source: string): { out: string; error: MelError | null } {
  const chunks: string[] = [];
  const result = run(source, { write: (text) => void chunks.push(text) });
  return { out: chunks.join(""), error: result.ok ? null : result.error };
}

function output(source: string): string {
  const { out, error } = attempt(source);
  if (error) throw new Error(`${error.phase} [${error.line}:${error.col}] ${error.message}`);
  return out;
}

function failure(source: string): MelError {
  const { error } = attempt(source);
  if (!error) throw new Error("expected this program to fail, but it ran");
  return error;
}

const example = (name: string): string =>
  readFileSync(`${import.meta.dir}/../examples/${name}`, "utf8");

describe("expressions", () => {
  test("arithmetic respects precedence", () => {
    expect(output("say(2 + 3 * 4)")).toBe("14\n");
    expect(output("say((2 + 3) * 4)")).toBe("20\n");
    expect(output("say(7 % 4)")).toBe("3\n");
    expect(output("say(-3 + 1)")).toBe("-2\n");
  });

  test("strings concatenate with anything", () => {
    expect(output('say("lvl " + 30)')).toBe("lvl 30\n");
    expect(output('say("a" + true)')).toBe("atrue\n");
  });

  test("comparison and equality", () => {
    expect(output("say(2 < 10, 2 == 2, 2 != 2)")).toBe("true true false\n");
    expect(output('say("a" < "b")')).toBe("true\n");
    expect(output("say([1, 2] == [1, 2])")).toBe("true\n");
  });

  test("only air and false are falsy", () => {
    expect(output('if 0 { say("zero is truthy") }')).toBe("zero is truthy\n");
    expect(output('if air { say("no") } else { say("air is falsy") }')).toBe("air is falsy\n");
    expect(output("say(not false, not air, not 0)")).toBe("true true false\n");
  });

  test("and/or short-circuit and return operands", () => {
    expect(output('say(false and boom)')).toBe("false\n");
    expect(output('say(air or "fallback")')).toBe("fallback\n");
  });
});

describe("statements", () => {
  test("give binds, assignment mutates", () => {
    expect(output("give x = 1\nx = x + 41\nsay(x)")).toBe("42\n");
  });

  test("blocks scope their own gives", () => {
    expect(output('give x = "outer"\nif true { give x = "inner" }\nsay(x)')).toBe("outer\n");
  });

  test("if / else if / else", () => {
    const source = (n: number) =>
      `give n = ${n}\nif n > 10 { say("big") } else if n > 5 { say("mid") } else { say("small") }`;
    expect(output(source(20))).toBe("big\n");
    expect(output(source(7))).toBe("mid\n");
    expect(output(source(1))).toBe("small\n");
  });

  test("while with break and continue", () => {
    const source = `give i = 0
give seen = []
while true {
  i = i + 1
  if i > 6 { break }
  if i % 2 == 0 { continue }
  push(seen, i)
}
say(seen)`;
    expect(output(source)).toBe("[1, 3, 5]\n");
  });

  test("for walks lists, ranges and strings", () => {
    expect(output("give t = 0\nfor n in [1, 2, 3] { t = t + n }\nsay(t)")).toBe("6\n");
    expect(output("say(range(2, 6))")).toBe("[2, 3, 4, 5]\n");
    expect(output('give s = ""\nfor c in "abc" { s = c + s }\nsay(s)')).toBe("cba\n");
  });

  test("craft, drop and recursion", () => {
    const source = `craft fib(n) {
  if n < 2 { drop n }
  drop fib(n - 1) + fib(n - 2)
}
say(fib(15))`;
    expect(output(source)).toBe("610\n");
  });

  test("crafts close over their defining scope", () => {
    const source = `craft counter() {
  give n = 0
  craft tick() { n = n + 1  drop n }
  drop tick
}
give c = counter()
c()
say(c())`;
    expect(output(source)).toBe("2\n");
  });

  test("a craft without drop yields air", () => {
    expect(output("craft nothing() { give x = 1 }\nsay(nothing())")).toBe("air\n");
  });
});

describe("lists and indexing", () => {
  test("read, write and grow", () => {
    expect(output("give l = [10, 20, 30]\nsay(l[1])")).toBe("20\n");
    expect(output("give l = [1, 2]\nl[0] = 9\nsay(l)")).toBe("[9, 2]\n");
    expect(output("give l = []\npush(l, 1)\npush(l, 2)\nsay(len(l), l)")).toBe("2 [1, 2]\n");
    expect(output("say([1] + [2, 3])")).toBe("[1, 2, 3]\n");
  });

  test("strings index by character, not byte", () => {
    expect(output('say(chars("abc")[2])')).toBe("c\n");
    expect(output(`say(len("${toGlyph("hello")}"))`)).toBe("5\n");
  });
});

describe("the enchantment alphabet", () => {
  test("26 distinct single-codepoint glyphs", () => {
    expect(GLYPHS.length).toBe(26);
    expect(new Set(GLYPHS).size).toBe(26);
    for (const glyph of GLYPHS) expect(Array.from(glyph).length).toBe(1);
  });

  test("round-trips through latin, discarding case", () => {
    const sample = "The Quick Brown Fox Jumps Over The Lazy Dog";
    expect(toLatin(toGlyph(sample))).toBe(sample.toLowerCase());
  });

  test("source-aware transliteration leaves strings and comments alone", () => {
    const source = 'say("keep me") # and me\n';
    expect(toGlyphCode(source)).toBe('⋔∫‖("keep me") # and me\n');
  });

  test("glyph source and latin source are the same program", () => {
    const programs = [
      'say("hello")',
      "craft double(n) { drop n * 2 }\nsay(double(21))",
      'give xs = [1, 2, 3]\nfor x in xs { if x == 2 { say("two") } }',
    ];
    for (const latin of programs) {
      expect(output(toGlyphCode(latin))).toBe(output(latin));
    }
  });

  test("mixed glyph and latin identifiers resolve to one name", () => {
    expect(output("give ⊤⁞ = 20\nsay(hp + 1)")).toBe("21\n");
  });

  test("identifiers are case-insensitive", () => {
    expect(output("give Sword = 3\nsay(SWORD + sword)")).toBe("6\n");
  });
});

describe("errors are values", () => {
  test("lex error carries a position", () => {
    const error = failure('say("unterminated)');
    expect(error.phase).toBe("lex");
    expect(error.line).toBe(1);
  });

  test("parse error names what was expected", () => {
    const error = failure("craft broken( { }");
    expect(error.phase).toBe("parse");
    expect(error.message).toContain("expected");
  });

  test("runtime errors: unknown name, arity, divide by zero, bad index", () => {
    expect(failure("say(ghost)").message).toContain("unknown name");
    expect(failure("craft one(a) { }\none()").message).toContain("wants 1");
    expect(failure("say(1 / 0)").message).toContain("divide by zero");
    expect(failure("say([1][5])").message).toContain("outside");
    expect(failure("break").message).toContain("outside of a loop");
  });

  test("a failing program still keeps the output it produced first", () => {
    const { out, error } = attempt('say("before")\nsay(ghost)');
    expect(out).toBe("before\n");
    expect(error?.line).toBe(2);
  });
});

describe("examples", () => {
  const names = ["hello", "fizzbuzz", "cipher", "enchanting-table"];

  test.each(names)("%s runs identically in both source forms", (name) => {
    const glyphOut = output(example(`${name}.mel`));
    const latinOut = output(example(`latin/${name}.mel`));
    expect(glyphOut).toBe(latinOut);
    expect(glyphOut.length).toBeGreaterThan(0);
  });

  test("the shipped .mel files really are written in glyphs", () => {
    for (const name of names) {
      const glyphCount = Array.from(example(`${name}.mel`)).filter((ch) =>
        (GLYPHS as readonly string[]).includes(ch),
      ).length;
      expect(glyphCount).toBeGreaterThan(10);
    }
  });

  test("cipher.mel round-trips the meme sentence", () => {
    const out = output(example("cipher.mel")).trim().split("\n");
    expect(out[0]).toMatch(/[∫⅃¡≺Ŀ]/);
    expect(out[1]).toContain("enchantment table");
    expect(out[2]).toBe("true");
  });

  test("enchanting-table.mel obeys the wiki's published slot bounds", () => {
    const lines = output(example("enchanting-table.mel")).split("\n");
    const slots = lines.filter((line) => line.includes("levels  ·"));
    expect(slots.length).toBe(12);

    // bottom slot with 15 bookshelves is max(xpBase, 30), so always exactly 30
    // https://minecraft.wiki/w/Enchanting_table_mechanics
    const fifteenShelfBottoms = [slots[2], slots[5]];
    for (const slot of fifteenShelfBottoms) {
      expect(slot).toMatch(/^\s+30 levels/);
    }

    // no offer may pair two enchantments from the same exclusion group
    for (const slot of slots) {
      const names = slot.split("·")[1] ?? "";
      const damage = ["sharpness", "smite", "bane of arthropods"].filter((e) => names.includes(e));
      expect(damage.length).toBeLessThan(2);
      expect(names.includes("fortune") && names.includes("silk touch")).toBe(false);
    }
  });

  test("every letter has a glyph and every glyph a letter", () => {
    expect(LETTERS.length).toBe(GLYPHS.length);
    expect(toGlyph(LETTERS)).toBe(GLYPHS.join(""));
  });
});
