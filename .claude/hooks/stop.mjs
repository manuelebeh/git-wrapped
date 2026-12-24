#!/usr/bin/env node
// When the agent wants to stop (Claude Code, Codex, Grok Build, Antigravity): runs test.sh if a
// file changed since the session started or since the last pass. A failure sends the agent back to
// work once. On the second stop (`stop_hook_active`) it never blocks, so it cannot loop: it warns
// the user instead. A tool that does not say whether this is a second stop is sent back once until
// the next pass. Antigravity ignores a hook that fails: with --antigravity, the agent is sent back
// by a JSON decision and exit 0.
// `stop.mjs --baseline` runs when a session starts and only records the state of the files. In
// Antigravity it runs before each call to the model, and only the first one records.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const antigravity = process.argv.includes("--antigravity");
const input = JSON.parse(readFileSync(0, "utf8"));
// Antigravity also calls this when the user cancels or after an error: do not restart the agent.
if (input.terminationReason && input.terminationReason !== "NO_TOOL_CALL") {
  process.exit(0);
}
const session = String(
  input.session_id ??
    input.sessionId ??
    input.conversation_id ??
    input.conversationId ??
    "unknown",
).replace(/[^\w-]/g, "");
const dir = join(tmpdir(), "git-wrapped-agent");
const stateFile = join(
  dir,
  `${createHash("sha256").update(ROOT).digest("hex").slice(0, 8)}-${session}`,
);

/** A hash of every tracked or new file: a commit alone does not change it. */
function fingerprint() {
  const list = spawnSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 1e8 },
  ).stdout;
  const hash = createHash("sha256");
  for (const file of [...new Set(list.split("\0"))].filter(Boolean).sort()) {
    hash.update(`${file}\0`);
    try {
      hash.update(readFileSync(resolve(ROOT, file)));
    } catch {
      hash.update("missing");
    }
  }
  return hash.digest("hex");
}

/** `passed`: the files at the start or at the last pass. `sentBack`: since then, once already. */
function read() {
  try {
    return JSON.parse(readFileSync(stateFile, "utf8"));
  } catch {
    return null;
  }
}

function save(value) {
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(stateFile, JSON.stringify(value));
    return true;
  } catch {
    // Without a saved state, the next stop runs the checks again.
    return false;
  }
}

const state = read();
if (process.argv.includes("--baseline")) {
  // Not on resume, nor later in a session: files left broken before must still be checked.
  if (state === null && !(input.invocationNum > 0)) {
    save({ passed: fingerprint() });
  }
  process.exit(0);
}
const now = fingerprint();
/** Whether the tool says that this is a second stop; undefined when it does not say. */
const told =
  input.stop_hook_active ??
  input.continuationActive ??
  (typeof input.loop_count === "number" ? input.loop_count > 0 : undefined);
if (state?.passed !== now) {
  const { status, stdout, stderr } = spawnSync(join(ROOT, "test.sh"), {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 1e8,
  });
  // Sent back only when the next stop will know it: from the tool, or from the saved state.
  const sendBack = () =>
    told === undefined
      ? !state?.sentBack && save({ ...state, sentBack: true })
      : !told;
  if (status === 0) {
    save({ passed: now });
  } else if (!sendBack()) {
    const warning = "./test.sh still fails: this work is not finished.";
    console.log(
      JSON.stringify(
        antigravity
          ? { decision: "stop", reason: warning }
          : { systemMessage: warning },
      ),
    );
  } else {
    // Some tools force colours on: their codes are noise for the agent.
    const output = stripVTControlCharacters(`${stdout}${stderr}`).slice(-8000);
    const reason = `./test.sh fails. Fix the cause, never the test, then finish. If you cannot, say so.\n${output}`;
    if (antigravity) {
      console.log(JSON.stringify({ decision: "continue", reason }));
    } else {
      console.error(reason);
      process.exit(2);
    }
  }
}
