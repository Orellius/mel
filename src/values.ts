// MEL runtime values and scopes.
// Public: Value, MelFn, Builtin, MelIO, Env, MelRuntimeError, stringify, truthy, valueEquals, typeName.
// Lives apart from interpreter.ts so builtins.ts can depend on the value model without
// importing the evaluator (and creating a cycle).
// NOT responsible for evaluating anything — it only describes what a value is and how it prints.

import type { Stmt } from "./ast.ts";

export type MelIO = { write: (text: string) => void };

export type MelFn = {
  kind: "fn";
  name: string;
  params: string[];
  body: Stmt[];
  closure: Env;
};

export type Builtin = {
  kind: "builtin";
  name: string;
  call: (args: Value[]) => Value;
};

export type Value = number | string | boolean | null | Value[] | MelFn | Builtin;

export class MelRuntimeError extends Error {
  line = 0;
  col = 0;
}

export function fail(message: string): never {
  throw new MelRuntimeError(message);
}

export class Env {
  private readonly slots = new Map<string, Value>();

  constructor(private readonly parent: Env | null = null) {}

  define(name: string, value: Value): void {
    this.slots.set(name, value);
  }

  lookup(name: string): Value {
    for (let env: Env | null = this; env !== null; env = env.parent) {
      if (env.slots.has(name)) return env.slots.get(name)!;
    }
    return fail(`unknown name "${name}"`);
  }

  assign(name: string, value: Value): void {
    for (let env: Env | null = this; env !== null; env = env.parent) {
      if (env.slots.has(name)) {
        env.slots.set(name, value);
        return;
      }
    }
    fail(`cannot assign to "${name}" — it was never given`);
  }
}

export function typeName(value: Value): string {
  if (value === null) return "air";
  if (Array.isArray(value)) return "list";
  if (typeof value === "object") return value.kind === "fn" ? "craft" : "builtin";
  return typeof value === "boolean" ? "bool" : typeof value;
}

export function stringify(value: Value): string {
  if (value === null) return "air";
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Object.is(value, -0) ? "0" : String(value);
  if (Array.isArray(value)) return `[${value.map(stringify).join(", ")}]`;
  return value.kind === "fn" ? `<craft ${value.name}>` : `<builtin ${value.name}>`;
}

/** Only air and false are falsy — 0 and "" are truthy. */
export function truthy(value: Value): boolean {
  return value !== null && value !== false;
}

export function valueEquals(a: Value, b: Value): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => valueEquals(item, b[i]!));
  }
  return a === b;
}
