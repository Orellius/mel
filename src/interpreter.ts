// MEL evaluator: a tree-walking interpreter over the AST.
// Public: execBlock(stmts, env) and evaluate(expr, env), used by mel.ts.
// Control flow (drop/break/continue) unwinds through sentinel throws rather than a
// status enum threaded through every exec — the sentinels never escape this file.
// NOT responsible for parsing, for the standard library (builtins.ts), or for turning
// a MelRuntimeError into a Result (mel.ts does that at the public boundary).

import type { Expr, Pos, Stmt } from "./ast.ts";
import {
  Env,
  MelRuntimeError,
  fail,
  stringify,
  truthy,
  typeName,
  valueEquals,
  type Value,
} from "./values.ts";

class ReturnSignal {
  constructor(readonly value: Value) {}
}
class BreakSignal {}
class ContinueSignal {}

function locate<T>(at: Pos, action: () => T): T {
  try {
    return action();
  } catch (thrown) {
    if (thrown instanceof MelRuntimeError && thrown.line === 0) {
      thrown.line = at.line;
      thrown.col = at.col;
    }
    throw thrown;
  }
}

/** Top-level entry: same as execBlock, but turns a stray drop/break/continue into a real error. */
export function runProgram(stmts: Stmt[], env: Env): Value {
  try {
    return execBlock(stmts, env);
  } catch (signal) {
    if (signal instanceof ReturnSignal) return fail("drop outside of a craft");
    if (signal instanceof BreakSignal) return fail("break outside of a loop");
    if (signal instanceof ContinueSignal) return fail("continue outside of a loop");
    throw signal;
  }
}

export function execBlock(stmts: Stmt[], env: Env): Value {
  let last: Value = null;
  for (const stmt of stmts) last = execStmt(stmt, env);
  return last;
}

function execStmt(stmt: Stmt, env: Env): Value {
  switch (stmt.kind) {
    case "give":
      env.define(stmt.name, evaluate(stmt.value, env));
      return null;

    case "assign": {
      const value = evaluate(stmt.value, env);
      const target = stmt.target;
      if (target.kind === "name") {
        locate(stmt, () => env.assign(target.name, value));
        return null;
      }
      const container = evaluate(target.target, env);
      const index = evaluate(target.index, env);
      locate(target, () => setIndex(container, index, value));
      return null;
    }

    case "craft":
      env.define(stmt.name, {
        kind: "fn",
        name: stmt.name,
        params: stmt.params,
        body: stmt.body,
        closure: env,
      });
      return null;

    case "if":
      if (truthy(evaluate(stmt.cond, env))) return execBlock(stmt.then, new Env(env));
      if (stmt.otherwise) return execBlock(stmt.otherwise, new Env(env));
      return null;

    case "while":
      while (truthy(evaluate(stmt.cond, env))) {
        try {
          execBlock(stmt.body, new Env(env));
        } catch (signal) {
          if (signal instanceof BreakSignal) break;
          if (!(signal instanceof ContinueSignal)) throw signal;
        }
      }
      return null;

    case "for": {
      const iterable = evaluate(stmt.iterable, env);
      const items: Value[] = Array.isArray(iterable)
        ? [...iterable]
        : typeof iterable === "string"
          ? Array.from(iterable)
          : locate(stmt, () => fail(`cannot walk a ${typeName(iterable)} with for`));
      for (const item of items) {
        const scope = new Env(env);
        scope.define(stmt.name, item);
        try {
          execBlock(stmt.body, scope);
        } catch (signal) {
          if (signal instanceof BreakSignal) break;
          if (!(signal instanceof ContinueSignal)) throw signal;
        }
      }
      return null;
    }

    case "drop":
      throw new ReturnSignal(stmt.value ? evaluate(stmt.value, env) : null);

    case "break":
      throw new BreakSignal();

    case "continue":
      throw new ContinueSignal();

    case "expr":
      return evaluate(stmt.expr, env);
  }
}

export function evaluate(expr: Expr, env: Env): Value {
  switch (expr.kind) {
    case "number":
    case "string":
    case "bool":
      return expr.value;

    case "air":
      return null;

    case "name":
      return locate(expr, () => env.lookup(expr.name));

    case "list":
      return expr.items.map((item) => evaluate(item, env));

    case "unary": {
      const operand = evaluate(expr.operand, env);
      if (expr.op === "not") return !truthy(operand);
      if (typeof operand !== "number") {
        return locate(expr, () => fail(`cannot negate a ${typeName(operand)}`));
      }
      return -operand;
    }

    case "logical": {
      const left = evaluate(expr.left, env);
      if (expr.op === "and") return truthy(left) ? evaluate(expr.right, env) : left;
      return truthy(left) ? left : evaluate(expr.right, env);
    }

    case "binary":
      return locate(expr, () =>
        applyBinary(expr.op, evaluate(expr.left, env), evaluate(expr.right, env)),
      );

    case "index":
      return locate(expr, () =>
        readIndex(evaluate(expr.target, env), evaluate(expr.index, env)),
      );

    case "call": {
      const callee = evaluate(expr.callee, env);
      const args = expr.args.map((arg) => evaluate(arg, env));
      return locate(expr, () => invoke(callee, args));
    }
  }
}

function invoke(callee: Value, args: Value[]): Value {
  if (callee !== null && typeof callee === "object" && !Array.isArray(callee)) {
    if (callee.kind === "builtin") return callee.call(args);
    if (args.length !== callee.params.length) {
      fail(
        `craft ${callee.name} wants ${callee.params.length} argument(s), got ${args.length}`,
      );
    }
    const scope = new Env(callee.closure);
    callee.params.forEach((param, i) => scope.define(param, args[i]!));
    try {
      execBlock(callee.body, scope);
    } catch (signal) {
      if (signal instanceof ReturnSignal) return signal.value;
      throw signal;
    }
    return null;
  }
  return fail(`cannot call a ${typeName(callee)}`);
}

function wholeIndex(index: Value, length: number): number {
  if (typeof index !== "number" || !Number.isInteger(index)) {
    fail(`index must be a whole number, got ${stringify(index)}`);
  }
  if (index < 0 || index >= length) fail(`index ${index} is outside 0..${length - 1}`);
  return index;
}

function readIndex(target: Value, index: Value): Value {
  if (Array.isArray(target)) return target[wholeIndex(index, target.length)]!;
  if (typeof target === "string") {
    const chars = Array.from(target);
    return chars[wholeIndex(index, chars.length)]!;
  }
  return fail(`cannot index a ${typeName(target)}`);
}

function setIndex(target: Value, index: Value, value: Value): void {
  if (!Array.isArray(target)) fail(`cannot assign into a ${typeName(target)}`);
  target[wholeIndex(index, target.length)] = value;
}

function applyBinary(op: string, left: Value, right: Value): Value {
  if (op === "==") return valueEquals(left, right);
  if (op === "!=") return !valueEquals(left, right);

  if (op === "+") {
    if (typeof left === "number" && typeof right === "number") return left + right;
    if (Array.isArray(left) && Array.isArray(right)) return [...left, ...right];
    if (typeof left === "string" || typeof right === "string") {
      return stringify(left) + stringify(right);
    }
    return fail(`cannot add a ${typeName(left)} and a ${typeName(right)}`);
  }

  if (op === "<" || op === ">" || op === "<=" || op === ">=") {
    const comparable =
      (typeof left === "number" && typeof right === "number") ||
      (typeof left === "string" && typeof right === "string");
    if (!comparable) fail(`cannot compare a ${typeName(left)} with a ${typeName(right)}`);
    const a = left as number;
    const b = right as number;
    return op === "<" ? a < b : op === ">" ? a > b : op === "<=" ? a <= b : a >= b;
  }

  if (typeof left !== "number" || typeof right !== "number") {
    fail(`cannot use ${op} on a ${typeName(left)} and a ${typeName(right)}`);
  }
  if ((op === "/" || op === "%") && right === 0) fail(`cannot divide by zero`);
  return op === "-" ? left - right : op === "*" ? left * right : op === "/" ? left / right : left % right;
}
