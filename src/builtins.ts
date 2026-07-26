// The MEL standard library — every name a program gets for free.
// Public: createBuiltins(io) -> Builtin[], installed into the global Env by mel.ts.
// Kept out of interpreter.ts so the evaluator stays about evaluation and the library
// stays a flat, readable table you can extend with one entry.
// NOT responsible for arity dispatch beyond its own checks, or for error positions
// (the interpreter attaches line/col when a builtin throws).

import { toGlyph, toLatin } from "./alphabet.ts";
import { fail, stringify, typeName, type Builtin, type MelIO, type Value } from "./values.ts";

function asNumber(name: string, value: Value): number {
  if (typeof value !== "number") fail(`${name} wanted a number, got ${typeName(value)}`);
  return value;
}

function asString(name: string, value: Value): string {
  if (typeof value !== "string") fail(`${name} wanted a string, got ${typeName(value)}`);
  return value;
}

function asList(name: string, value: Value): Value[] {
  if (!Array.isArray(value)) fail(`${name} wanted a list, got ${typeName(value)}`);
  return value;
}

function at(args: Value[], index: number): Value {
  return index < args.length ? args[index]! : null;
}

export function createBuiltins(io: MelIO): Builtin[] {
  const define = (name: string, call: (args: Value[]) => Value): Builtin => ({
    kind: "builtin",
    name,
    call,
  });

  return [
    define("say", (args) => {
      io.write(args.map(stringify).join(" ") + "\n");
      return null;
    }),

    define("len", (args) => {
      const value = at(args, 0);
      if (typeof value === "string") return Array.from(value).length;
      if (Array.isArray(value)) return value.length;
      return fail(`len wanted a string or list, got ${typeName(value)}`);
    }),

    define("str", (args) => stringify(at(args, 0))),

    define("num", (args) => {
      const value = at(args, 0);
      if (typeof value === "number") return value;
      const parsed = Number(asString("num", value).trim());
      if (Number.isNaN(parsed)) fail(`num cannot read "${stringify(value)}" as a number`);
      return parsed;
    }),

    define("range", (args) => {
      const first = asNumber("range", at(args, 0));
      const hasEnd = args.length > 1;
      const start = hasEnd ? first : 0;
      const end = hasEnd ? asNumber("range", at(args, 1)) : first;
      const step = args.length > 2 ? asNumber("range", at(args, 2)) : 1;
      if (step === 0) fail("range step cannot be 0");
      const out: Value[] = [];
      for (let i = start; step > 0 ? i < end : i > end; i += step) out.push(i);
      return out;
    }),

    define("push", (args) => {
      const list = asList("push", at(args, 0));
      list.push(at(args, 1));
      return list;
    }),

    define("chars", (args) => Array.from(asString("chars", at(args, 0))) as Value[]),

    define("join", (args) => {
      const list = asList("join", at(args, 0));
      const sep = args.length > 1 ? asString("join", at(args, 1)) : "";
      return list.map(stringify).join(sep);
    }),

    define("find", (args) => {
      const haystack = at(args, 0);
      const needle = at(args, 1);
      if (typeof haystack === "string") return haystack.indexOf(asString("find", needle));
      const list = asList("find", haystack);
      return list.findIndex((item) => item === needle);
    }),

    define("glyph", (args) => toGlyph(stringify(at(args, 0)))),

    define("latin", (args) => toLatin(stringify(at(args, 0)))),
  ];
}
