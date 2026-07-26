#!/usr/bin/env bun
// Builds the self-contained MEL showcase page.
// Public surface is argv: `bun scripts/showcase.ts [outfile]` (default dist/index.html).
// Examples are read from examples/latin/ at build time and the interpreter is bundled in,
// so the page can never drift from the repo and every output on it is really computed.
// NOT responsible for the page's design — that lives in web/showcase.html, which this fills in.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dir, "..");
// docs/ so GitHub Pages can serve it straight off main with no workflow
const outFile = process.argv[2] ?? join(root, "docs", "index.html");

const EXAMPLES = ["hello", "fizzbuzz", "cipher", "enchanting-table"];

const entry = join(root, "dist", ".showcase-entry.ts");
mkdirSync(dirname(entry), { recursive: true });
writeFileSync(
  entry,
  [
    `import { run, formatError, stringify } from ${JSON.stringify(join(root, "src", "mel.ts"))};`,
    `import { toGlyphCode, toLatinCode, toGlyph, toLatin, GLYPHS, LETTERS } from ${JSON.stringify(join(root, "src", "alphabet.ts"))};`,
    `(globalThis as unknown as { MEL: unknown }).MEL = { run, formatError, stringify, toGlyphCode, toLatinCode, toGlyph, toLatin, GLYPHS, LETTERS };`,
  ].join("\n"),
);

const built = await Bun.build({ entrypoints: [entry], target: "browser", minify: true });
if (!built.success) {
  console.error(built.logs.join("\n"));
  process.exit(1);
}
const bundle = await built.outputs[0]!.text();

const sources = Object.fromEntries(
  EXAMPLES.map((name) => [
    name,
    readFileSync(join(root, "examples", "latin", `${name}.mel`), "utf8"),
  ]),
);

const page = readFileSync(join(root, "web", "showcase.html"), "utf8")
  .split("/*__MEL_EXAMPLES__*/")
  .join(JSON.stringify(sources))
  .split("/*__MEL_BUNDLE__*/")
  .join(bundle);

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, page);

const kb = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KB`;
console.log(`showcase -> ${outFile}  (page ${kb(page.length)}, interpreter ${kb(bundle.length)})`);
