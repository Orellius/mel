// MEL grammar: recursive-descent statements, precedence-climbing expressions.
// Public: parse(tokens) -> Result<Stmt[], MelError>.
// Failure is a value at the boundary; internally a ParseFail sentinel unwinds to parse()
// so every production can bail without threading Results through 20 call sites.
// NOT responsible for name resolution, arity, or types — all of that is the interpreter's.
// Tested through run() end-to-end plus explicit malformed-source cases.

import type { Expr, Stmt } from "./ast.ts";
import { melError, type MelError } from "./diagnostic.ts";
import type { Token, TokenKind } from "./lexer.ts";
import { err, ok, type Result } from "./result.ts";

class ParseFail extends Error {
  constructor(readonly detail: MelError) {
    super(detail.message);
  }
}

const COMPARISON_OPS = new Set(["<", ">", "<=", ">="]);
const TERM_OPS = new Set(["+", "-"]);
const FACTOR_OPS = new Set(["*", "/", "%"]);

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    while (!this.at("eof")) stmts.push(this.statement());
    return stmts;
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)]!;
  }

  private at(kind: TokenKind, text?: string): boolean {
    const token = this.peek();
    return token.kind === kind && (text === undefined || token.text === text);
  }

  private advance(): Token {
    const token = this.peek();
    if (token.kind !== "eof") this.pos++;
    return token;
  }

  private match(kind: TokenKind, text?: string): Token | null {
    if (!this.at(kind, text)) return null;
    return this.advance();
  }

  private expect(kind: TokenKind, text: string | undefined, what: string): Token {
    if (!this.at(kind, text)) this.fail(`expected ${what}, found ${this.describe(this.peek())}`);
    return this.advance();
  }

  private describe(token: Token): string {
    return token.kind === "eof" ? "end of file" : `"${token.text}"`;
  }

  private fail(message: string): never {
    const token = this.peek();
    throw new ParseFail(melError("parse", message, token.line, token.col));
  }

  private block(what: string): Stmt[] {
    this.expect("op", "{", `"{" after ${what}`);
    const body: Stmt[] = [];
    while (!this.at("op", "}")) {
      if (this.at("eof")) this.fail(`unclosed block — expected "}" to end ${what}`);
      body.push(this.statement());
    }
    this.advance();
    return body;
  }

  private statement(): Stmt {
    const token = this.peek();
    if (token.kind === "keyword") {
      switch (token.text) {
        case "give":
          return this.giveStmt();
        case "craft":
          return this.craftStmt();
        case "if":
          return this.ifStmt();
        case "while":
          return this.whileStmt();
        case "for":
          return this.forStmt();
        case "drop":
          return this.dropStmt();
        case "break":
        case "continue": {
          this.advance();
          return { kind: token.text as "break" | "continue", line: token.line, col: token.col };
        }
      }
    }
    return this.expressionStmt();
  }

  private giveStmt(): Stmt {
    const start = this.advance();
    const name = this.expect("name", undefined, "a name after give");
    this.expect("op", "=", '"=" in a give');
    const value = this.expression();
    return { kind: "give", name: name.text, value, line: start.line, col: start.col };
  }

  private craftStmt(): Stmt {
    const start = this.advance();
    const name = this.expect("name", undefined, "a name after craft");
    this.expect("op", "(", '"(" after the craft name');
    const params: string[] = [];
    if (!this.at("op", ")")) {
      do {
        params.push(this.expect("name", undefined, "a parameter name").text);
      } while (this.match("op", ","));
    }
    this.expect("op", ")", '")" after the parameter list');
    const body = this.block("a craft body");
    return { kind: "craft", name: name.text, params, body, line: start.line, col: start.col };
  }

  private ifStmt(): Stmt {
    const start = this.advance();
    const cond = this.expression();
    const then = this.block("an if body");
    let otherwise: Stmt[] | null = null;
    if (this.match("keyword", "else")) {
      otherwise = this.at("keyword", "if") ? [this.ifStmt()] : this.block("an else body");
    }
    return { kind: "if", cond, then, otherwise, line: start.line, col: start.col };
  }

  private whileStmt(): Stmt {
    const start = this.advance();
    const cond = this.expression();
    const body = this.block("a while body");
    return { kind: "while", cond, body, line: start.line, col: start.col };
  }

  private forStmt(): Stmt {
    const start = this.advance();
    const name = this.expect("name", undefined, "a loop variable after for");
    this.expect("keyword", "in", '"in" after the loop variable');
    const iterable = this.expression();
    const body = this.block("a for body");
    return { kind: "for", name: name.text, iterable, body, line: start.line, col: start.col };
  }

  private dropStmt(): Stmt {
    const start = this.advance();
    const bare = this.at("op", "}") || this.at("eof");
    const value = bare ? null : this.expression();
    return { kind: "drop", value, line: start.line, col: start.col };
  }

  private expressionStmt(): Stmt {
    const expr = this.expression();
    if (this.at("op", "=")) {
      const eq = this.advance();
      if (expr.kind !== "name" && expr.kind !== "index") {
        throw new ParseFail(melError("parse", "cannot assign to that", eq.line, eq.col));
      }
      const value = this.expression();
      return { kind: "assign", target: expr, value, line: expr.line, col: expr.col };
    }
    return { kind: "expr", expr, line: expr.line, col: expr.col };
  }

  private expression(): Expr {
    return this.orExpr();
  }

  private orExpr(): Expr {
    let left = this.andExpr();
    while (this.match("keyword", "or")) {
      const right = this.andExpr();
      left = { kind: "logical", op: "or", left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private andExpr(): Expr {
    let left = this.equality();
    while (this.match("keyword", "and")) {
      const right = this.equality();
      left = { kind: "logical", op: "and", left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private equality(): Expr {
    let left = this.comparison();
    while (this.at("op", "==") || this.at("op", "!=")) {
      const op = this.advance().text;
      const right = this.comparison();
      left = { kind: "binary", op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private comparison(): Expr {
    let left = this.term();
    while (this.peek().kind === "op" && COMPARISON_OPS.has(this.peek().text)) {
      const op = this.advance().text;
      const right = this.term();
      left = { kind: "binary", op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private term(): Expr {
    let left = this.factor();
    while (this.peek().kind === "op" && TERM_OPS.has(this.peek().text)) {
      const op = this.advance().text;
      const right = this.factor();
      left = { kind: "binary", op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private factor(): Expr {
    let left = this.unary();
    while (this.peek().kind === "op" && FACTOR_OPS.has(this.peek().text)) {
      const op = this.advance().text;
      const right = this.unary();
      left = { kind: "binary", op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private unary(): Expr {
    if (this.at("op", "-") || this.at("keyword", "not")) {
      const token = this.advance();
      const operand = this.unary();
      const op = token.text === "-" ? "-" : "not";
      return { kind: "unary", op, operand, line: token.line, col: token.col };
    }
    return this.postfix();
  }

  private postfix(): Expr {
    let expr = this.primary();
    for (;;) {
      if (this.at("op", "(")) {
        this.advance();
        const args: Expr[] = [];
        if (!this.at("op", ")")) {
          do {
            args.push(this.expression());
          } while (this.match("op", ","));
        }
        this.expect("op", ")", '")" after the arguments');
        expr = { kind: "call", callee: expr, args, line: expr.line, col: expr.col };
        continue;
      }
      if (this.at("op", "[")) {
        this.advance();
        const index = this.expression();
        this.expect("op", "]", '"]" after the index');
        expr = { kind: "index", target: expr, index, line: expr.line, col: expr.col };
        continue;
      }
      return expr;
    }
  }

  private primary(): Expr {
    const token = this.peek();
    const at = { line: token.line, col: token.col };

    if (token.kind === "number") {
      this.advance();
      return { kind: "number", value: Number(token.text), ...at };
    }
    if (token.kind === "string") {
      this.advance();
      return { kind: "string", value: token.text, ...at };
    }
    if (token.kind === "name") {
      this.advance();
      return { kind: "name", name: token.text, ...at };
    }
    if (token.kind === "keyword") {
      if (token.text === "true" || token.text === "false") {
        this.advance();
        return { kind: "bool", value: token.text === "true", ...at };
      }
      if (token.text === "air") {
        this.advance();
        return { kind: "air", ...at };
      }
    }
    if (this.at("op", "(")) {
      this.advance();
      const inner = this.expression();
      this.expect("op", ")", '")" after the expression');
      return inner;
    }
    if (this.at("op", "[")) {
      this.advance();
      const items: Expr[] = [];
      if (!this.at("op", "]")) {
        do {
          if (this.at("op", "]")) break;
          items.push(this.expression());
        } while (this.match("op", ","));
      }
      this.expect("op", "]", '"]" after the list');
      return { kind: "list", items, ...at };
    }

    this.fail(`expected an expression, found ${this.describe(token)}`);
  }
}

export function parse(tokens: Token[]): Result<Stmt[], MelError> {
  try {
    return ok(new Parser(tokens).parseProgram());
  } catch (failure) {
    if (failure instanceof ParseFail) return err(failure.detail);
    throw failure;
  }
}
