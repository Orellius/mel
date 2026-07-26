// MEL tokenizer. Reads glyph source, ASCII source, or a mix — identifiers are normalised
// to lowercase latin through alphabet.letterOf(), so the glyph is an encoding, not a dialect.
// Public: tokenize(source) -> Result<Token[], MelError>, Token, TokenKind, KEYWORDS.
// This file is where the two source forms collapse into one; nothing downstream sees glyphs.
// NOT responsible for grammar, precedence, or literal-type coercion beyond number/string scanning.
// Tested indirectly through run() in test/mel.test.ts, plus explicit lex-error cases.

import { letterOf } from "./alphabet.ts";
import { melError, type MelError } from "./diagnostic.ts";
import { err, ok, type Result } from "./result.ts";

export type TokenKind = "number" | "string" | "name" | "keyword" | "op" | "eof";

export type Token = { kind: TokenKind; text: string; line: number; col: number };

export const KEYWORDS = new Set([
  "give",
  "craft",
  "drop",
  "if",
  "else",
  "while",
  "for",
  "in",
  "break",
  "continue",
  "true",
  "false",
  "air",
  "and",
  "or",
  "not",
]);

const TWO_CHAR_OPS = new Set(["==", "!=", "<=", ">="]);
const ONE_CHAR_OPS = new Set(["+", "-", "*", "/", "%", "<", ">", "=", "(", ")", "{", "}", "[", "]", ","]);

const isDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= "0" && ch <= "9";

export function tokenize(source: string): Result<Token[], MelError> {
  const chars = Array.from(source);
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let col = 1;

  const peek = (offset = 0): string | undefined => chars[i + offset];
  const bump = (): string => {
    const ch = chars[i++]!;
    if (ch === "\n") {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  while (i < chars.length) {
    const ch = peek()!;

    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
      bump();
      continue;
    }
    if (ch === "#") {
      while (i < chars.length && peek() !== "\n") bump();
      continue;
    }

    const startLine = line;
    const startCol = col;

    if (isDigit(ch)) {
      let text = "";
      while (isDigit(peek())) text += bump();
      if (peek() === "." && isDigit(peek(1))) {
        text += bump();
        while (isDigit(peek())) text += bump();
      }
      tokens.push({ kind: "number", text, line: startLine, col: startCol });
      continue;
    }

    if (ch === '"') {
      bump();
      let text = "";
      let closed = false;
      while (i < chars.length) {
        const inner = bump();
        if (inner === '"') {
          closed = true;
          break;
        }
        if (inner === "\n") break;
        if (inner === "\\") {
          if (i >= chars.length) break;
          const escaped = bump();
          text +=
            escaped === "n" ? "\n" : escaped === "t" ? "\t" : escaped === "0" ? "\0" : escaped;
          continue;
        }
        text += inner;
      }
      if (!closed) return err(melError("lex", "unterminated string", startLine, startCol));
      tokens.push({ kind: "string", text, line: startLine, col: startCol });
      continue;
    }

    if (letterOf(ch) !== undefined || ch === "_") {
      let name = "";
      while (i < chars.length) {
        const next = peek()!;
        const letter = letterOf(next);
        if (letter !== undefined) {
          name += letter;
          bump();
        } else if (next === "_" || isDigit(next)) {
          name += bump();
        } else {
          break;
        }
      }
      const kind: TokenKind = KEYWORDS.has(name) ? "keyword" : "name";
      tokens.push({ kind, text: name, line: startLine, col: startCol });
      continue;
    }

    const pair = ch + (peek(1) ?? "");
    if (TWO_CHAR_OPS.has(pair)) {
      bump();
      bump();
      tokens.push({ kind: "op", text: pair, line: startLine, col: startCol });
      continue;
    }
    if (ONE_CHAR_OPS.has(ch)) {
      bump();
      tokens.push({ kind: "op", text: ch, line: startLine, col: startCol });
      continue;
    }

    return err(melError("lex", `unknown character "${ch}" — not in the enchantment alphabet`, startLine, startCol));
  }

  tokens.push({ kind: "eof", text: "", line, col });
  return ok(tokens);
}
