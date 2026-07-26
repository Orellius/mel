// The public face of MEL: source in, Result out. Everything a host (CLI, REPL, test,
// future playground) needs is here, and nothing here knows about a terminal.
// Public: createSession(io), run(source, io), stdoutIO, and the re-exported error helpers.
// Errors are values at this boundary — lex, parse, and runtime failures all arrive as MelError.
// NOT responsible for reading files or formatting output; cli.ts owns that.

import { createBuiltins } from "./builtins.ts";
import { melError, type MelError } from "./diagnostic.ts";
import { runProgram } from "./interpreter.ts";
import { tokenize } from "./lexer.ts";
import { parse } from "./parser.ts";
import { err, ok, type Result } from "./result.ts";
import { Env, MelRuntimeError, type MelIO, type Value } from "./values.ts";

export { formatError, type MelError } from "./diagnostic.ts";
export { stringify, type MelIO, type Value } from "./values.ts";
export type { Result } from "./result.ts";

export const stdoutIO: MelIO = { write: (text) => void process.stdout.write(text) };

export type MelSession = { evaluate: (source: string) => Result<Value, MelError> };

export function createSession(io: MelIO = stdoutIO): MelSession {
  const globals = new Env();
  for (const builtin of createBuiltins(io)) globals.define(builtin.name, builtin);

  return {
    evaluate(source: string): Result<Value, MelError> {
      const tokens = tokenize(source);
      if (!tokens.ok) return tokens;

      const program = parse(tokens.value);
      if (!program.ok) return program;

      try {
        return ok(runProgram(program.value, globals));
      } catch (thrown) {
        if (thrown instanceof MelRuntimeError) {
          return err(melError("run", thrown.message, thrown.line || 1, thrown.col || 1));
        }
        throw thrown;
      }
    },
  };
}

export function run(source: string, io: MelIO = stdoutIO): Result<Value, MelError> {
  return createSession(io).evaluate(source);
}
