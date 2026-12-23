#!/usr/bin/env node
// After an edit (Claude Code and Codex): Biome formats and lints the edited files. What it
// cannot fix goes back to the agent (exit 2; the edit itself stays).

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { editedFiles } from "./guard.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const { tool_input: input = {}, cwd = ROOT } = JSON.parse(
  readFileSync(0, "utf8"),
);
const biome = resolve(ROOT, "node_modules/.bin/biome");
const files = editedFiles(input)
  .map((file) => resolve(cwd, file))
  .filter((file) => existsSync(file) && !relative(ROOT, file).startsWith(".."));

if (files.length > 0 && existsSync(biome)) {
  // An import added before its first use must survive until the next edit.
  const args = ["check", "--write", "--skip=correctness/noUnusedImports"];
  const run = () =>
    spawnSync(
      biome,
      [
        ...args,
        "--no-errors-on-unmatched",
        "--files-ignore-unknown=true",
        ...files,
      ],
      { cwd: ROOT, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } },
    );
  // Twice at most: formatting can reveal something that a second pass fixes.
  let result = run();
  if (result.status !== 0) result = run();
  const { status, stdout, stderr } = result;
  if (status !== 0) {
    console.error(`${stdout}${stderr}`.slice(0, 6000));
    process.exit(2);
  }
}
