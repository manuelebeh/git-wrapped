#!/usr/bin/env node
// Before a tool runs (Claude Code, Codex, Grok Build, Antigravity): refuses destructive git
// commands, reads of secret files, and edits of the checks themselves. Exit 2 blocks, and stderr
// goes to the agent. Antigravity ignores a hook that fails: with --antigravity, the answer is a
// JSON decision and exit 0.
// A guardrail against mistakes, not a security boundary: a script can still get around it.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** The path without symbolic links, also for a file that does not exist yet. */
function real(path) {
  try {
    return realpathSync(path);
  } catch {
    const parent = dirname(path);
    return parent === path ? path : join(real(parent), basename(path));
  }
}

export const ROOT = real(fileURLToPath(new URL("../..", import.meta.url)));

/** The path from the root of the project: "" is the root, "../x" is outside. */
export function fromRoot(path, cwd = ROOT) {
  return relative(ROOT, real(resolve(cwd, path)));
}

// The checks and the guardrails: only the user changes them. No difference between upper and
// lower case, like the file system of macOS.
const PROTECTED =
  /^(test\.sh|\.claude\/settings\.json|\.claude\/hooks(\/.*)?|\.codex(\/.*)?|\.agents\/hooks\.json)$/i;
/** What a deletion or a move must not take away: the checks, and every folder above them. */
const PROTECTED_PATHS = [
  "test.sh",
  ".claude",
  ".claude/settings.json",
  ".claude/hooks",
  ".codex",
  ".agents",
  ".agents/hooks.json",
].map((path) => join(ROOT, path));
for (let folder = resolve(ROOT); ; folder = dirname(folder)) {
  PROTECTED_PATHS.push(folder);
  if (dirname(folder) === folder) break;
}

const ENV_FILE = /^\.env([*?[{].*|\.(?!example$).+)?$/i;
const KEY_FILE = /^[^.].*\.(pem|key|p12|pfx)$/;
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
  // Shell words that stand before a command.
  "if",
  "then",
  "elif",
  "else",
  "while",
  "until",
  "do",
  "!",
  "{",
]);
/** Commands that change every file they name, and those that only change the last one. */
const WRITERS = new Set(["rm", "mv", "tee", "chmod", "truncate", "dd"]);
const COPIERS = new Set(["cp", "ln", "install"]);
/** More folders than this on one line: no more are added. */
const MAX_FOLDERS = 20;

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
  return PROTECTED.test(fromRoot(path, cwd));
}

/** Deleting or moving this path takes a check away: itself, a folder above it, a wildcard. */
function takesProtected(path, cwd) {
  const target = resolve(ROOT, fromRoot(path, cwd));
  // In one pass, so that no replacement is replaced again: * ? [abc] {a,b}, then plain text.
  const literal = (text) => text.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
  const pattern = target.replace(
    /\*|\?|\[[^\]]*\]|\{[^{}]*\}|[^*?[{]+|./g,
    (part) => {
      if (part === "*") return "[^/]*";
      if (part === "?" || /^\[.+\]$/.test(part)) return "[^/]";
      if (/^\{.*\}$/.test(part)) {
        return `(${part.slice(1, -1).split(",").map(literal).join("|")})`;
      }
      return literal(part);
    },
  );
  const matcher = new RegExp(`^${pattern}$`, "i");
  return PROTECTED_PATHS.some((file) => matcher.test(file));
}

/** A bare name like "event.key" may be code in a search: it is a secret only if it exists. */
function isSecret(word, folders) {
  if (ENV_FILE.test(basename(word))) return true;
  if (!KEY_FILE.test(basename(word))) return false;
  if (/[/*?]/.test(word)) return true;
  // --key=client.key
  const file = word.slice(word.indexOf("=") + 1);
  return folders.some((folder) => existsSync(resolve(folder, file)));
}

/** The word with ~ and the known variables replaced. */
function expand(word) {
  return word
    .replace(/^~(?=\/|$)/, homedir())
    .replace(/\$\{?(\w+)\}?/g, (name, key) => process.env[key] ?? name);
}

/** Where `cd` goes, or null when only the shell can tell. */
function changeDirectory(target = "~", cwd = ROOT) {
  const path = expand(target);
  return /^-|[$*?]/.test(path) ? null : resolve(cwd, path);
}

const WORD = `"[^"]*"|'[^']*'|[^\\s;&|()<>\`"']+`;
/** `cd folder &&` at the start of a line, or `mkdir -p folder && cd folder &&`. */
const LEADING_CD = new RegExp(
  `^\\s*(?:mkdir\\s+(?:-p\\s+)?(${WORD})\\s*&&\\s*)?cd\\s+(${WORD})\\s*&&`,
);
/** A single &: what follows does not wait for the `cd`. */
const BACKGROUND = /(?<![&>])&(?![&>])/;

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
export function checkCommand(line, cwd = ROOT, previous = []) {
  // `cd folder && …` at the start, with a folder that exists: the rest runs there for sure.
  const start = BACKGROUND.test(line) ? null : line.match(LEADING_CD);
  if (start) {
    const next = changeDirectory(start[2].replace(/^["']|["']$/g, ""), cwd);
    if (next !== null && (existsSync(next) || start[1] === start[2])) {
      return checkCommand(line.slice(start[0].length), next, [
        ...previous,
        cwd,
      ]);
    }
  }
  // Any other `cd` may fail, or not hold for the rest of the line (a subshell, a loop). So the
  // folders add up, and a command is refused if it does harm in one of them.
  const folders = new Set([cwd]);
  for (const command of parse(line)) {
    let words = command.map(expand);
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

    if (["cd", "pushd", "popd"].includes(name)) {
      for (const folder of [...folders]) {
        const next = name === "popd" ? null : changeDirectory(args[0], folder);
        // `cd -`, `popd`, `cd $(…)`: back to a known folder, or to the project.
        for (const path of next === null ? [...previous, ROOT] : [next]) {
          if (folders.size < MAX_FOLDERS) folders.add(path);
        }
      }
      if (folders.size >= MAX_FOLDERS) folders.add(ROOT);
      continue;
    }
    if (SHELLS.has(name)) {
      const i = args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
      const script = i >= 0 ? args[i + 1] : undefined;
      for (const folder of script ? folders : []) {
        const reason = checkCommand(script, folder);
        if (reason) return reason;
      }
    }
    if (name === "git") {
      const reason = checkGit(args);
      if (reason) return reason;
    }
    const places = [...folders];
    if (words.some((word) => isSecret(word, places))) {
      return "it names a secret file (.env, key or certificate)";
    }
    if (INTERPRETERS.test(name) && args.some((a) => SECRET_IN_CODE.test(a))) {
      return "its code names a .env file";
    }
    const inPlace =
      (name === "sed" || name === "perl") &&
      args.some((arg) => /^-[a-z0-9]*i/.test(arg));
    const files = args
      // Without the options and the redirections.
      .filter(
        (arg, i) => !/^(-|[<>]$)/.test(arg) && !/^[<>]$/.test(args[i - 1]),
      )
      .map((arg) => arg.replace(/^of=/, ""));
    const written = [
      ...(WRITERS.has(name) || inPlace ? files : []),
      ...(COPIERS.has(name) ? files.slice(-1) : []),
      ...words.filter((_, i) => words[i - 1] === ">"),
    ];
    const removed = { rm: files, mv: files.slice(0, -1) }[name] ?? [];
    if (
      places.some(
        (place) =>
          written.some((file) => isProtected(file, place)) ||
          removed.some((file) => takesProtected(file, place)),
      )
    ) {
      return "it changes a check or a guardrail";
    }
  }
  return null;
}

/** Bash: Claude Code, Codex. Shell: Grok Build's documentation; the next one: what it sends. */
const COMMAND_TOOLS = new Set([
  "Bash",
  "Shell",
  "run_terminal_command",
  "run_command", // Antigravity
]);

/** The tool and its input: Grok Build and Antigravity write the names differently. */
export function readMessage(message) {
  const tool = message.tool_name ?? message.toolName ?? message.toolCall?.name;
  const input =
    message.tool_input ?? message.toolInput ?? message.toolCall?.args;
  if (!tool || !input) throw new Error("no tool or no input");
  return { tool, input, cwd: message.cwd ?? ROOT };
}

/** Files a tool names: one path (Claude Code, Grok Build, Antigravity) or a patch (Codex). */
export function editedFiles(input) {
  const path =
    input.file_path ??
    input.filePath ??
    input.notebook_path ??
    input.path ??
    input.target_file ??
    input.Path;
  if (path) return [path];
  const patch = String(input.command ?? input.patch ?? input.input ?? "");
  return [
    ...patch.matchAll(
      /^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm,
    ),
  ].map((match) => match[1].trim());
}

/** The patterns of a glob field: "*.ts !*.{pem,key}" is *.ts, !*.pem and !*.key. */
function globs(text) {
  const braces = (part) => {
    const group = part.match(/\{([^{}]*)\}/);
    if (!group) return [part];
    const before = part.slice(0, group.index);
    const after = part.slice(group.index + group[0].length);
    return group[1].split(",").flatMap((one) => braces(before + one + after));
  };
  return (text.match(/(?:\{[^{}]*\}|[^\s,{])+/g) ?? []).flatMap(braces);
}

/**
 * Whether a search is aimed at a secret file. It cannot see what a search of a folder finds.
 * Every field counts but the text to find, since not all tools name the path the same way.
 */
function searchesSecret(input) {
  return Object.entries(input)
    .filter(([key]) => !["pattern", "query", "regex"].includes(key))
    .flatMap(([key, value]) =>
      [value]
        .flat()
        .filter((text) => typeof text === "string")
        .flatMap((text) => (/glob/i.test(key) ? globs(text) : [text])),
    )
    .filter((text) => !text.startsWith("!"))
    .some((text) => {
      // In a glob, unlike in the shell, * also matches a dot at the start: *.env*
      const name = basename(text).replace(/^\*+(?=\.env)/i, "");
      return ENV_FILE.test(name) || KEY_FILE.test(name);
    });
}

export function check(message) {
  const { tool, input, cwd: from } = readMessage(message);
  if (COMMAND_TOOLS.has(tool)) {
    const command = input.command ?? input.CommandLine;
    const line = Array.isArray(command) ? command.at(-1) : command;
    if (typeof line !== "string") throw new Error("no command");
    return checkCommand(line, from);
  }
  // The name of the search tool of Grok Build is not known; `search_replace` is its edit tool.
  if (/^(grep|search(?!_replace))/i.test(tool)) {
    return searchesSecret(input)
      ? "it searches a secret file (.env, key or certificate)"
      : null;
  }
  const files = editedFiles(input);
  // A name this file does not know. Letting it through turned the guard off, silently (#123).
  if (files.length === 0) throw new Error(`no file in a call to ${tool}`);
  if (
    files.some((file) =>
      [ENV_FILE, KEY_FILE].some((secret) => secret.test(basename(file))),
    )
  ) {
    return "it is a secret file (.env, key or certificate)";
  }
  if (!/^read/i.test(tool) && files.some((file) => isProtected(file, from))) {
    return "it changes a check or a guardrail";
  }
  return null;
}

// Real paths: Node gives this file's own path without symbolic links, but not the one it was
// called with. A plain comparison turned the guard off, silently, behind a link.
if (real(process.argv[1] ?? "") === real(fileURLToPath(import.meta.url))) {
  let reason;
  try {
    reason = check(JSON.parse(readFileSync(0, "utf8")));
  } catch (error) {
    reason = `the guard could not read the call (${error})`;
  }
  if (reason) {
    const text = `Blocked by .claude/hooks/guard.mjs: ${reason}. Do not work around it: ask the user to do it.`;
    if (process.argv.includes("--antigravity")) {
      console.log(JSON.stringify({ decision: "deny", reason: text }));
    } else {
      console.error(text);
      process.exit(2);
    }
  }
}
