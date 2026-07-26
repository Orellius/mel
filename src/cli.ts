#!/usr/bin/env bun
// The mel command: run a script, open a REPL, transliterate between glyph and latin,
// or print the alphabet. Public surface is argv — every behaviour here is one subcommand.
// Transliteration defaults to source-aware (string literals and comments survive); --raw
// ciphers every letter, which is what you want for prose rather than code.
// NOT responsible for language semantics — it only reads files and prints what mel.ts returns.

import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { alphabetTable, toGlyph, toGlyphCode, toLatin, toLatinCode } from "./alphabet.ts";
import { createSession, formatError, stdoutIO, stringify } from "./mel.ts";

const USAGE = `mel — the Minecraft Enchantment Language

  mel <file.mel>            run a script
  mel run <file.mel>        run a script
  mel repl                  start a REPL
  mel glyph [--raw] <in>    latin source (or text) -> enchantment glyphs
  mel latin [--raw] <in>    enchantment glyphs -> latin
  mel alphabet              print the glyph table
  mel help                  this text

<in> is a file path if one exists, otherwise the text itself.
--raw transliterates every letter; the default leaves string literals and comments alone.`;

function readInput(target: string | undefined): string {
  if (target === undefined) {
    console.error("mel: missing input");
    process.exit(2);
  }
  if (target === "-") return readFileSync(0, "utf8");
  return existsSync(target) ? readFileSync(target, "utf8") : target;
}

function runFile(path: string | undefined): void {
  if (path === undefined || !existsSync(path)) {
    console.error(`mel: cannot find script ${path ?? "<none>"}`);
    process.exit(2);
  }
  const source = readFileSync(path, "utf8");
  const result = createSession(stdoutIO).evaluate(source);
  if (!result.ok) {
    console.error(formatError(source, result.error));
    process.exit(1);
  }
}

function repl(): void {
  const session = createSession(stdoutIO);
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: "mel ⊐ " });

  console.log(`MEL REPL — :alphabet for the glyph table, :quit to leave\n`);
  rl.prompt();

  rl.on("line", (line) => {
    const source = line.trim();
    if (source === ":quit" || source === ":q") {
      rl.close();
      return;
    }
    if (source === ":alphabet") {
      console.log(alphabetTable());
    } else if (source.length > 0) {
      const result = session.evaluate(source);
      if (!result.ok) console.error(formatError(source, result.error));
      else if (result.value !== null) console.log(stringify(result.value));
    }
    rl.prompt();
  });

  rl.on("close", () => process.exit(0));
}

function transliterate(direction: "glyph" | "latin", args: string[]): void {
  const raw = args.includes("--raw");
  const target = args.find((arg) => arg !== "--raw");
  const source = readInput(target);
  const convert =
    direction === "glyph" ? (raw ? toGlyph : toGlyphCode) : raw ? toLatin : toLatinCode;
  process.stdout.write(convert(source));
  if (!source.endsWith("\n")) process.stdout.write("\n");
}

function main(argv: string[]): void {
  // EPIPE arrives as an event, not a throw — without this, `mel script.mel | head`
  // dumps a stack trace instead of exiting the way every other CLI does
  process.stdout.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EPIPE") process.exit(0);
  });

  const [command, ...rest] = argv;

  switch (command) {
    case undefined:
    case "help":
    case "-h":
    case "--help":
      console.log(USAGE);
      return;
    case "alphabet":
      console.log(alphabetTable());
      return;
    case "repl":
      repl();
      return;
    case "run":
      runFile(rest[0]);
      return;
    case "glyph":
    case "latin":
      transliterate(command, rest);
      return;
    default:
      runFile(command);
  }
}

main(process.argv.slice(2));
