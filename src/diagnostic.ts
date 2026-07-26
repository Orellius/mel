export type Phase = "lex" | "parse" | "run";

export type MelError = {
  phase: Phase;
  message: string;
  line: number;
  col: number;
};

export function melError(phase: Phase, message: string, line: number, col: number): MelError {
  return { phase, message, line, col };
}

export function formatError(source: string, error: MelError): string {
  const line = source.split("\n")[error.line - 1] ?? "";
  const caret = " ".repeat(Math.max(0, error.col - 1)) + "^";
  return [
    `${error.phase} error [${error.line}:${error.col}] ${error.message}`,
    `  ${line}`,
    `  ${caret}`,
  ].join("\n");
}
