// MEL syntax tree. Every node carries the source position of its first token so the
// interpreter can report a line/col without re-walking the token stream.
// Public: Expr, Stmt (and the Pos mixin). Produced by parser.ts, consumed by interpreter.ts.
// NOT responsible for evaluation semantics or for validity beyond shape.

export type Pos = { line: number; col: number };

export type Expr =
  | (Pos & { kind: "number"; value: number })
  | (Pos & { kind: "string"; value: string })
  | (Pos & { kind: "bool"; value: boolean })
  | (Pos & { kind: "air" })
  | (Pos & { kind: "name"; name: string })
  | (Pos & { kind: "list"; items: Expr[] })
  | (Pos & { kind: "unary"; op: "-" | "not"; operand: Expr })
  | (Pos & { kind: "binary"; op: string; left: Expr; right: Expr })
  | (Pos & { kind: "logical"; op: "and" | "or"; left: Expr; right: Expr })
  | (Pos & { kind: "call"; callee: Expr; args: Expr[] })
  | (Pos & { kind: "index"; target: Expr; index: Expr });

/** The only two things you can assign into — anything else is a parse error, not a runtime one. */
export type AssignTarget = Extract<Expr, { kind: "name" } | { kind: "index" }>;

export type Stmt =
  | (Pos & { kind: "give"; name: string; value: Expr })
  | (Pos & { kind: "assign"; target: AssignTarget; value: Expr })
  | (Pos & { kind: "craft"; name: string; params: string[]; body: Stmt[] })
  | (Pos & { kind: "if"; cond: Expr; then: Stmt[]; otherwise: Stmt[] | null })
  | (Pos & { kind: "while"; cond: Expr; body: Stmt[] })
  | (Pos & { kind: "for"; name: string; iterable: Expr; body: Stmt[] })
  | (Pos & { kind: "drop"; value: Expr | null })
  | (Pos & { kind: "break" })
  | (Pos & { kind: "continue" })
  | (Pos & { kind: "expr"; expr: Expr });
