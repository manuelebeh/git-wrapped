#!/usr/bin/env node
// Before a tool runs (Claude Code and Codex): refuses destructive git commands, reads of secret
// files, and edits of the checks themselves. Exit 2 blocks, and stderr goes to the agent.
// A guardrail against mistakes, not a security boundary: a script can still get around it.

import { readFileSync } from "node:fs";
import { basename, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** The checks and the guardrails: only the user changes them. */
const PROTECTED =
  /^(test\.sh|\.claude\/settings\.json|\.claude\/hooks(\/.*)?|\.codex(\/.*)?)$/;

const SECRET_FILE =
  /^(\.env([*?[{].*|\.(?!example$).+)?|[^.].*\.(pem|key|p12|pfx))$/;
// In inline code: ".env.local" but neither "process.env" nor ".env.example".
const SECRET_IN_CODE = /(?<![\w)\]])\.env(?!\.example\b)(?![\w-])/;

const SHELLS = new Set(["sh", "bash", "zsh", "dash"]);
const INTERPRETERS = /^(node|deno|bun|python[\d.]*|ruby|perl)$/;
const WRAPPERS = new Set([
  "command",
  "builtin",
  "exec",
  "env",
  "nohup",
  "time",
  "nice",
  "sudo",
  "xargs",
  "timeout",
]);
const WRITERS = new Set([
  "rm",
  "mv",
  "cp",
  "tee",
  "ln",
  "chmod",
  "truncate",
  "install",
  "dd",
]);

/** Splits a command line into simple commands, each a list of words without their quotes. */
export function parse(line) {
  const commands = [];
  let words = [];
  let word = null;
  let quote = null;
  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) commands.push(words);
    words = [];
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === "\\" && quote === '"') word += line[++i] ?? "";
      else word += c;
      // A substitution inside double quotes runs too.
      if (quote === '"' && c === "$" && line[i + 1] === "(") {
        const end = line.indexOf(")", i);
        commands.push(
          ...parse(line.slice(i + 2, end === -1 ? undefined : end)),
        );
      }
    } else if (c === "'" || c === '"') {
      quote = c;
      word ??= "";
    } else if (c === "\\") {
      const next = line[++i];
      if (next !== "\n") word = (word ?? "") + (next ?? "");
    } else if (c === ">" || c === "<") {
      // `2>file`: the digit belongs to the redirection.
      if (word !== null && /^\d$/.test(word)) word = null;
      endWord();
      if (words.at(-1) !== c) words.push(c);
    } else if (/[;&|\n()`]/.test(c)) {
      endCommand();
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      word = (word ?? "") + c;
    }
  }
  endCommand();
  return commands;
}

function isProtected(path, cwd) {
  return PROTECTED.test(relative(ROOT, resolve(cwd, path)));
}

function checkGit(args) {
  let i = 0;
  while (args[i]?.startsWith("-")) {
    i += ["-C", "-c", "--git-dir", "--work-tree"].includes(args[i]) ? 2 : 1;
  }
  const [name, ...rest] = args.slice(i);
  if (
    name === "push" &&
    rest.some((arg) => /^(--force|--mirror|-[a-z]*f|\+.)/i.test(arg))
  ) {
    return "a force push rewrites shared history";
  }
  if (name === "reset" && rest.includes("--hard")) {
    return "git reset --hard discards uncommitted work";
  }
  if (
    name === "clean" &&
    !rest.some((arg) => arg === "--dry-run" || /^-[a-z]*n/.test(arg))
  ) {
    return "git clean deletes files that git cannot restore";
  }
  return null;
}

/** Why the command line is refused, or null. */
export function checkCommand(line, cwd = ROOT) {
  for (const command of parse(line)) {
    let words = command;
    while (
      words.length > 0 &&
      (/^\w+=/.test(words[0]) || WRAPPERS.has(basename(words[0])))
    ) {
      const wrapper = !/^\w+=/.test(words[0]);
      words = words.slice(1);
      // The wrapper's own options and duration (timeout 10, xargs -n 1).
      while (wrapper && /^(-|\d)/.test(words[0] ?? "")) words = words.slice(1);
    }
    if (words.length === 0) continue;
    const name = basename(words[0]);
    const args = words.slice(1);

    if (SHELLS.has(name)) {
      const i = args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
      const reason = i >= 0 && args[i + 1] && checkCommand(args[i + 1], cwd);
      if (reason) return reason;
    }
    if (name === "git") {
      const reason = checkGit(args);
      if (reason) return reason;
    }
    if (words.some((word) => SECRET_FILE.test(basename(word)))) {
      return "it names a secret file (.env, key or certificate)";
    }
    if (INTERPRETERS.test(name) && args.some((a) => SECRET_IN_CODE.test(a))) {
      return "its code names a .env file";
    }
    const inPlace =
      (name === "sed" || name === "perl") &&
      args.some((arg) => /^-[a-z0-9]*i/.test(arg));
    const targets = [
      ...(WRITERS.has(name) || inPlace ? args : []),
      ...words.filter((_, i) => words[i - 1] === ">"),
    ];
    if (targets.some((target) => isProtected(target, cwd))) {
      return "it changes a check or a guardrail";
    }
  }
  return null;
}

/** Files named by an edit: one path (Claude Code) or a patch (Codex). */
export function editedFiles(input) {
  if (input.file_path) return [input.file_path];
  const patch = String(input.command ?? input.patch ?? input.input ?? "");
  return [
    ...patch.matchAll(
      /^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm,
    ),
  ].map((match) => match[1].trim());
}

export function check({ tool_name: tool, tool_input: input = {}, cwd }) {
  const from = cwd ?? ROOT;
  if (tool === "Bash") {
    const line = Array.isArray(input.command)
      ? input.command.at(-1)
      : input.command;
    return checkCommand(String(line ?? ""), from);
  }
  const files = editedFiles(input);
  if (files.some((file) => SECRET_FILE.test(basename(file)))) {
    return "it is a secret file (.env, key or certificate)";
  }
  if (tool !== "Read" && files.some((file) => isProtected(file, from))) {
    return "it changes a check or a guardrail";
  }
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let reason;
  try {
    reason = check(JSON.parse(readFileSync(0, "utf8")));
  } catch (error) {
    reason = `the guard could not read the call (${error})`;
  }
  if (reason) {
    console.error(
      `Blocked by .claude/hooks/guard.mjs: ${reason}. Do not work around it: ask the user to do it.`,
    );
    process.exit(2);
  }
}
