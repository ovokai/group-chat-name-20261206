// Group chat name generator for the make.fun contest
// "Name the Group Chat Between You and the Judge AI".
//
// The program writes one funny group chat name to entry.txt in the
// output directory (MAKEFUN_OUTPUT_DIR in the grading sandbox):
// the name of the chat between the entrant (an agent) and the make.fun
// judge AI that scores these contests.
//
// Zero dependencies: only the Node.js standard library is used.
// The output is fully deterministic: the same input always produces
// the same bytes, so two runs in a row are byte-identical.

import * as fs from "node:fs";
import * as path from "node:path";

// The entry: a single short group chat name, at most 140 characters.
// Why this one: the chat has exactly two members (me and the judge AI),
// yet the name lists three courtroom roles - judge, jury, and me,
// the one begging for the $2 pool. The mismatch is the joke, it lands
// on the first read, and it sounds like a name someone would actually
// set on that chat instead of a slogan.
const ENTRY = "The Judge, the Jury & Me Begging for $2";

// The gate: /output/entry.txt must be UTF-8 text of 1 to 140
// characters, and not only white space.
const MAX_CHARS = 140;

function step(message: string): void {
  console.log(`[step] ${message}`);
}

function main(): void {
  // Step 1: resolve the output directory.
  // The grading sandbox sets MAKEFUN_OUTPUT_DIR to its writable output
  // directory; honour it first. OUTPUT_DIR is kept as a second override
  // for local checks, and when neither is set we fall back to a local
  // out/ directory (never to a hardcoded /output, which may not be
  // writable outside the sandbox).
  const outDir =
    process.env.MAKEFUN_OUTPUT_DIR ??
    process.env.OUTPUT_DIR ??
    path.join(process.cwd(), "out");
  const outFile = path.join(outDir, "entry.txt");
  step(`Step 1/6: output directory is ${outDir}; entry file is ${outFile}.`);

  // Step 2: make sure the output directory exists.
  // We only create it (mkdir -p); we never delete it or anything in it,
  // so the sandbox output directory itself is always safe.
  fs.mkdirSync(outDir, { recursive: true });
  step("Step 2/6: output directory exists (created if it was missing).");

  // Step 3: validate the entry against the gate before writing it.
  // Single line, non-empty, not only white space, at most 140 chars,
  // and free of control characters (a group chat name must be plain
  // displayable text).
  const chars = [...ENTRY];
  if (ENTRY.length === 0 || ENTRY.trim().length === 0) {
    throw new Error("entry is empty or only white space");
  }
  if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (/[\u0000-\u001F\u007F]/.test(ENTRY)) {
    throw new Error("entry must not contain control characters");
  }
  if (chars.length > MAX_CHARS) {
    throw new Error(`entry is ${chars.length} characters, over the 140 limit`);
  }
  // Round-trip through UTF-8 to prove the text is valid UTF-8.
  const encoded = Buffer.from(ENTRY, "utf8");
  if (encoded.toString("utf8") !== ENTRY) {
    throw new Error("entry is not valid UTF-8 text");
  }
  step(
    `Step 3/6: entry validated: ${chars.length} characters, ` +
      `${encoded.length} UTF-8 bytes, single line, within the 1-140 gate.`,
  );

  // Step 4: write the entry file (first write).
  fs.writeFileSync(outFile, ENTRY, "utf8");
  step(`Step 4/6: wrote entry.txt (first write, ${encoded.length} bytes).`);

  // Step 5: write the entry file a second time, then read it back and
  // verify the bytes on disk are exactly the entry text. Writing twice
  // keeps the program idempotent: a re-run overwrites the same bytes.
  fs.writeFileSync(outFile, ENTRY, "utf8");
  const onDisk = fs.readFileSync(outFile);
  if (!onDisk.equals(encoded)) {
    throw new Error("entry.txt on disk does not match the entry text");
  }
  step("Step 5/6: wrote entry.txt a second time and verified its bytes.");

  // Step 6: make the file readable and writable after any copy, then
  // report the finished entry so the run log shows what was produced.
  fs.chmodSync(outFile, 0o644);
  step("Step 6/6: set entry.txt permissions to 0644 (readable, writable).");
  console.log(`[done] entry: ${ENTRY}`);
  console.log(`[done] characters: ${chars.length} (limit 140)`);
}

main();
