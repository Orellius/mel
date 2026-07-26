// The enchantment alphabet: 26 single codepoints, one per letter, chosen to resemble
// the Minecraft enchanting-table glyphs while rendering in a plain monospace font.
// Public: GLYPHS, letterOf, toGlyph/toLatin (raw cipher), toGlyphCode/toLatinCode (source-aware), alphabetTable.
// This is the ONLY place the glyph <-> letter mapping lives; swap a codepoint here if one fails to render.
// NOT responsible for tokenizing — the lexer asks letterOf() per character.
// Tested via round-trip properties in test/mel.test.ts.

export const LETTERS = "abcdefghijklmnopqrstuvwxyz";

export const GLYPHS = [
  "∫", // a  ∫
  "⅃", // b  ⅃
  "¡", // c  ¡
  "≺", // d  ≺
  "Ŀ", // e  Ŀ
  "⋯", // f  ⋯
  "⊣", // g  ⊣
  "⊤", // h  ⊤
  "¦", // i  ¦
  "⋮", // j  ⋮
  "⊹", // k  ⊹
  "⊦", // l  ⊦
  "⌐", // m  ⌐
  "⌁", // n  ⌁
  "⊓", // o  ⊓
  "⁞", // p  ⁞
  "⊐", // q  ⊐
  "∷", // r  ∷
  "⋔", // s  ⋔
  "⌙", // t  ⌙
  "≃", // u  ≃
  "⊥", // v  ⊥
  "∴", // w  ∴
  "⌿", // x  ⌿
  "‖", // y  ‖
  "∩", // z  ∩
] as const;

const glyphOfLetter = new Map<string, string>();
const letterOfGlyph = new Map<string, string>();
for (let i = 0; i < LETTERS.length; i++) {
  const letter = LETTERS[i]!;
  const glyph = GLYPHS[i]!;
  glyphOfLetter.set(letter, glyph);
  glyphOfLetter.set(letter.toUpperCase(), glyph);
  letterOfGlyph.set(glyph, letter);
}

/** Latin letter behind a character, whether it arrived as a glyph or as ASCII. Case is discarded. */
export function letterOf(ch: string): string | undefined {
  const fromGlyph = letterOfGlyph.get(ch);
  if (fromGlyph !== undefined) return fromGlyph;
  if (ch >= "a" && ch <= "z") return ch;
  if (ch >= "A" && ch <= "Z") return ch.toLowerCase();
  return undefined;
}

export function isGlyph(ch: string): boolean {
  return letterOfGlyph.has(ch);
}

/** Raw cipher: every letter becomes a glyph, everything else passes through. */
export function toGlyph(text: string): string {
  return Array.from(text, (ch) => glyphOfLetter.get(ch) ?? ch).join("");
}

/** Raw decipher: every glyph becomes a lowercase letter, everything else passes through. */
export function toLatin(text: string): string {
  return Array.from(text, (ch) => letterOfGlyph.get(ch) ?? ch).join("");
}

type Mapper = (ch: string) => string;

function mapCode(source: string, map: Mapper): string {
  const chars = Array.from(source);
  let out = "";
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i]!;
    if (ch === "#") {
      while (i < chars.length && chars[i] !== "\n") out += chars[i++];
      continue;
    }
    if (ch === '"') {
      out += chars[i++]!;
      while (i < chars.length) {
        const inner = chars[i]!;
        out += inner;
        i++;
        if (inner === "\\" && i < chars.length) out += chars[i++]!;
        else if (inner === '"') break;
      }
      continue;
    }
    out += map(ch);
    i++;
  }
  return out;
}

/** Transliterate MEL source, leaving string literals and comments untouched. */
export function toGlyphCode(source: string): string {
  return mapCode(source, (ch) => glyphOfLetter.get(ch) ?? ch);
}

export function toLatinCode(source: string): string {
  return mapCode(source, (ch) => letterOfGlyph.get(ch) ?? ch);
}

export function alphabetTable(): string {
  const rows: string[] = [];
  for (let start = 0; start < LETTERS.length; start += 13) {
    const slice = [...LETTERS.slice(start, start + 13)];
    rows.push(slice.map((l) => l.toUpperCase().padEnd(3)).join(""));
    rows.push(slice.map((_, i) => (GLYPHS[start + i] as string).padEnd(3)).join(""));
    rows.push("");
  }
  return rows.join("\n").trimEnd();
}
