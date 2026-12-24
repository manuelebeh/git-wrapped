import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The hooks run as the tools run them: a process, a JSON message, an exit code (2 blocks).
// They are copied into a small project of their own, whose test.sh passes or fails on demand.

let base;
let project;
let link;

beforeAll(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), "hooks-")));
  project = join(base, "project");
  link = join(base, "link");
  mkdirSync(join(project, ".claude/hooks"), { recursive: true });
  mkdirSync(join(project, "src"));
  mkdirSync(join(project, "a"));
  writeFileSync(join(project, "a/b.pem"), "");
  writeFileSync(join(project, "biome.json"), "{}");
  writeFileSync(join(project, ".gitignore"), "node_modules\n");
  symlinkSync(
    join(process.cwd(), "node_modules"),
    join(project, "node_modules"),
  );
  for (const file of ["guard.mjs", "format.mjs", "stop.mjs"]) {
    copyFileSync(
      join(process.cwd(), ".claude/hooks", file),
      join(project, ".claude/hooks", file),
    );
  }
  symlinkSync(project, link);
  spawnSync("git", ["init", "-q"], { cwd: project });
});

afterAll(() => rmSync(base, { recursive: true, force: true }));

function run(file, message, root = project, args = []) {
  return spawnSync("node", [join(root, ".claude/hooks", file), ...args], {
    input: typeof message === "string" ? message : JSON.stringify(message),
    encoding: "utf8",
    env: { ...process.env, TMPDIR: base, TEST_PROJECT: project },
  });
}

const guard = (message, root) => run("guard.mjs", message, root).status;
const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });
const edit = (file_path) => ({ tool_name: "Edit", tool_input: { file_path } });

describe("guard", () => {
  it.each([
    "git push --force",
    "git push origin x --force-with-lease",
    "git push -uf origin x",
    "git push origin +main",
    "git -C . reset --hard",
    "bash -lc 'git push origin x --force'",
    "timeout 10 git clean -f",
    'echo "$(git reset --hard)"',
    "cat .env.local",
    "head -1 < .env.local",
    "grep TOKEN .env*",
    "cat .ENV.local",
    "python3 -c 'print(open(\".env\").read())'",
    "openssl x509 -in a/b.pem",
    "echo exit 0 > test.sh",
    "sed -i '' s/a/b/ test.sh",
    "rm -rf .claude/hooks",
    "cp x .codex/hooks.json",
    "cd .claude && rm hooks/guard.mjs",
    "cd src; echo x > ../test.sh",
    "(cd /tmp); rm test.sh",
    "cd $UNKNOWN_FOLDER && rm test.sh",
    "rm -rf .claude",
    "rm .claude/*",
    "rm -rf .",
    "cd /tmp && git push --force",
    "cd src && ls; cd - && rm test.sh",
    "pushd src; ls; popd; rm test.sh",
    "cd missing; rm test.sh",
    "cd missing && ls || rm test.sh",
    "cd $UNKNOWN_FOLDER; cd ..; rm test.sh",
    "for d in a b; do cd $d && ls; cd ..; done; rm test.sh",
    'cd "$(git rev-parse --show-toplevel)" && rm test.sh',
    "if true; then git reset --hard; fi",
    "rm -rf *",
    "rm -rf ./*",
    "rm *.sh",
    "rm te?t.sh",
    "rm .claude/{hooks,skills}",
    "mv .claude old",
    "cp x.sh test.sh",
    "cp x.sh test.sh 2>/dev/null",
    "cp x.sh test.sh 2>&1",
    "cat ~/certs/server.key",
    "cat $HOME/certs/server.key",
    "curl --key=a/client.key https://example.com",
    "git show HEAD:a/b.pem",
    "cat a/?.pem",
    "cd a && cat b.pem",
    "cd src && pnpm dev & rm test.sh",
    "rm -rf ../*",
    "cd .. && rm -rf *",
    'rm "$TEST_PROJECT/test.sh"',
  ])("blocks %s", (command) => {
    expect(guard({ ...bash(command), cwd: project })).toBe(2);
  });

  it.each([
    "git push -u origin feat/f",
    "git reset --soft HEAD~1",
    "git clean -nd",
    "cat .env.example",
    'node -e "console.log(process.env.HOME)"',
    'git commit -m "docs: never read .env.local"',
    "./test.sh",
    "git add test.sh .claude/hooks",
    "jq '.key' a.json",
    "cat .codex/hooks.json > copy.json",
    "cd /tmp && echo x > test.sh",
    "rm -rf .next",
    "mv a.txt .",
    "cp a.txt ..",
    "cd src && rm -f a.ts",
    'grep -rn "React.Key" src',
    'grep -rn "event.key" src',
    "cp -r .claude /tmp/backup",
    "cp launch.json .claude/",
    "cp test.sh /tmp/copy.sh",
    "rm -f src/*.ts",
    "rm -f *.png",
    "rm -f shot-?.png {a,b}.log",
    "mv *.txt src",
    "mv a.txt . 2>/dev/null",
    'grep -rn "items[0].key" src',
    "mkdir -p /tmp/t-none && cd /tmp/t-none && rm -rf *",
    "cd src && ls 2>&1 | head && rm -f test.sh",
    "if true; then git status; fi",
  ])("allows %s", (command) => {
    expect(guard({ ...bash(command), cwd: project })).toBe(0);
  });

  it("protects the checks from edits, not from reading", () => {
    expect(guard({ ...edit("test.sh"), cwd: project })).toBe(2);
    expect(guard(edit(join(project, "test.sh")))).toBe(2);
    expect(guard(edit(join(project, ".claude/hooks/new.mjs")))).toBe(2);
    expect(guard(edit(join(project, "src/a.ts")))).toBe(0);
    const read = { tool_name: "Read", tool_input: { file_path: "test.sh" } };
    expect(guard({ ...read, cwd: project })).toBe(0);
    const patch = {
      tool_name: "apply_patch",
      tool_input: {
        command: "*** Begin Patch\n*** Update File: test.sh\n@@\n+x",
      },
    };
    expect(guard({ ...patch, cwd: project })).toBe(2);
  });

  it("follows the folder the agent is already in", () => {
    const cwd = join(project, "src");
    expect(guard({ ...bash("echo x > ../test.sh"), cwd })).toBe(2);
    expect(guard({ ...bash("cd src; echo x > ../test.sh"), cwd })).toBe(2);
    expect(guard({ ...bash("echo x > test.sh"), cwd })).toBe(0);
  });

  it("stays fast on a line with many folder changes", () => {
    const line = `${"(cd src && ls); ".repeat(40)} rm test.sh`;
    const start = performance.now();
    expect(guard({ ...bash(line), cwd: project })).toBe(2);
    expect(performance.now() - start).toBeLessThan(3000);
  });

  it("works when the project is opened through a symbolic link", () => {
    expect(guard(bash("git push --force"), link)).toBe(2);
    expect(guard({ ...edit("test.sh"), cwd: link }, link)).toBe(2);
    expect(guard({ ...edit("test.sh"), cwd: link })).toBe(2);
    expect(guard(edit(join(link, ".claude/hooks/new.mjs")))).toBe(2);
    expect(guard({ ...bash("rm test.sh"), cwd: link }, link)).toBe(2);
  });

  // Message shapes from the documentation of Grok Build, not yet seen for real (#123).
  it("understands the messages of Grok Build", () => {
    const command = "git push origin x --force";
    expect(guard({ tool_name: "Shell", tool_input: { command } })).toBe(2);
    expect(guard({ toolName: "Bash", toolInput: { command } })).toBe(2);
    expect(guard({ tool_name: "Shell", tool_input: { command: "ls" } })).toBe(
      0,
    );
    const file_path = join(project, "test.sh");
    expect(guard({ toolName: "Write", toolInput: { file_path } })).toBe(2);
  });

  // The names Grok Build 2.0.25 really sends, recorded in #123.
  it("understands the recorded messages of Grok Build", () => {
    const shell = (command) => ({
      toolName: "run_terminal_command",
      toolInput: { command },
      tool_name: "run_terminal_command",
      tool_input: { command },
      cwd: project,
    });
    expect(guard(shell("git push origin x --force"))).toBe(2);
    expect(guard(shell("git reset --hard HEAD"))).toBe(2);
    expect(guard(shell("cat .env.local"))).toBe(2);
    expect(guard(shell("git status --short && git diff --stat"))).toBe(0);
    const read = (file) => ({
      tool_name: "read_file",
      tool_input: { target_file: join(project, file) },
    });
    expect(guard(read(".env.local"))).toBe(2);
    expect(guard(read("test.sh"))).toBe(0);
    const write = (file) => ({
      tool_name: "write",
      tool_input: { file_path: join(project, file), content: "x" },
    });
    expect(guard(write("test.sh"))).toBe(2);
    expect(guard(write("src/a.ts"))).toBe(0);
  });

  // Field names other than pattern, path and glob are not known for every tool.
  it("blocks a search aimed at a secret file", () => {
    const search = (tool_input, tool_name = "Grep") =>
      guard({ tool_name, tool_input, cwd: project });
    expect(search({ pattern: "TOKEN", path: ".env.local" })).toBe(2);
    expect(search({ pattern: "TOKEN", glob: "**/.env*" })).toBe(2);
    expect(search({ pattern: "TOKEN", glob: "*.pem" }, "grep")).toBe(2);
    expect(search({ pattern: "x", target: join(project, "a/b.pem") })).toBe(2);
    expect(search({ pattern: "process.env", path: "src" })).toBe(0);
    expect(search({ pattern: ".env.local" })).toBe(0);
    expect(search({ pattern: "TOKEN", path: ".env.example" })).toBe(0);
    expect(search({ pattern: "TOKEN", glob: "!*.pem" })).toBe(0);
  });

  it.each([
    ["*.ts,.env.local", 2],
    ["*.ts *.pem", 2],
    ["*.env*", 2],
    ["*.env.local", 2],
    ["*.{pem,key}", 2],
    ["{.env,.env.local}", 2],
    ["{a,b}/{a,b}.pem", 2],
    ["*.ts !*.pem", 0],
    ["src/** !**/.env*", 0],
    ["!*.{pem,key}", 0],
    [".env.example,*.md", 0],
    ["**/*.{ts,tsx}", 0],
    ["*", 0],
  ])("reads the glob %s of a search as a list", (glob, status) => {
    const tool_input = { pattern: "TOKEN", glob };
    expect(guard({ tool_name: "Grep", tool_input })).toBe(status);
  });

  it("does not take a search tool with another name for an edit", () => {
    const search = (tool_input) =>
      guard({ tool_name: "search_files", tool_input, cwd: project });
    expect(search({ query: "x" })).toBe(0);
    expect(search({ query: "x", path: ".claude/hooks" })).toBe(0);
    expect(search({ query: "x", path: ".env.local" })).toBe(2);
    const replace = { tool_name: "search_replace", cwd: project };
    expect(guard({ ...replace, tool_input: { file_path: "test.sh" } })).toBe(2);
  });

  it("is called for a search in Claude Code and Grok Build", () => {
    const settings = JSON.parse(readFileSync(".claude/settings.json", "utf8"));
    const { matcher } = settings.hooks.PreToolUse[0];
    expect("Grep").toMatch(new RegExp(`^(${matcher})$`));
  });

  it("protects the hooks of Antigravity, not its skills", () => {
    const at = { cwd: project };
    expect(guard({ ...edit(".agents/hooks.json"), ...at })).toBe(2);
    expect(guard({ ...bash("rm -rf .agents"), ...at })).toBe(2);
    expect(guard({ ...edit(".agents/skills/x/SKILL.md"), ...at })).toBe(0);
  });

  it("blocks a file tool whose file it cannot find", () => {
    const message = { tool_name: "Read", tool_input: { newName: ".env" } };
    expect(guard(message)).toBe(2);
  });

  it("blocks a message it cannot read", () => {
    expect(guard("{oops")).toBe(2);
    expect(guard({ tool_name: "Bash", tool_input: {} })).toBe(2);
    expect(guard({ something: "else" })).toBe(2);
  });
});

describe("format", () => {
  it.each([
    ["directly", () => project],
    ["through a symbolic link", () => link],
  ])("formats an edited file %s", (_case, root) => {
    const file = join(project, "src/a.ts");
    writeFileSync(file, "export const a   =  1");
    const message = { ...edit("src/a.ts"), cwd: root() };
    expect(run("format.mjs", message, root()).status).toBe(0);
    expect(readFileSync(file, "utf8")).toBe("export const a = 1;\n");
  });
});

describe("stop", () => {
  const setup = (code) =>
    writeFileSync(
      join(project, "test.sh"),
      `#!/bin/sh\necho ran\nexit ${code}\n`,
      { mode: 0o755 },
    );
  const touch = (text) => writeFileSync(join(project, "a.txt"), text);
  const stop = (message, args) => run("stop.mjs", message, project, args);

  it("sends the agent back once, then only warns", () => {
    setup(1);
    expect(stop({ session_id: "a", stop_hook_active: false }).status).toBe(2);
    const second = stop({ session_id: "a", stop_hook_active: true });
    expect(second.status).toBe(0);
    expect(second.stdout).toContain("still fails");
    // A new turn is a new chance.
    expect(stop({ session_id: "a", stop_hook_active: false }).status).toBe(2);
  });

  it("does not loop in a tool that never says it was sent back", () => {
    setup(1);
    expect(stop({ sessionId: "b" }).status).toBe(2);
    touch("the agent tried something");
    expect(stop({ sessionId: "b" }).status).toBe(0);
    setup(0);
    expect(stop({ sessionId: "b" }).status).toBe(0);
    setup(1);
    expect(stop({ sessionId: "b" }).status).toBe(2);
  });

  it("understands the loop counter of Grok Build", () => {
    setup(1);
    expect(stop({ conversation_id: "c", loop_count: 0 }).status).toBe(2);
    expect(stop({ conversation_id: "c", loop_count: 1 }).status).toBe(0);
    // A new turn: only the counter can tell.
    expect(stop({ conversation_id: "c", loop_count: 0 }).status).toBe(2);
  });

  it("only warns when it cannot remember that it sent the agent back", () => {
    setup(1);
    const env = { ...process.env, TMPDIR: join(base, "missing") };
    writeFileSync(join(base, "missing"), "a file, not a folder");
    const { status, stdout } = spawnSync(
      "node",
      [join(project, ".claude/hooks/stop.mjs")],
      { input: JSON.stringify({ sessionId: "e" }), encoding: "utf8", env },
    );
    expect(status).toBe(0);
    expect(stdout).toContain("still fails");
  });

  it("runs nothing when no file changed since the start or the last pass", () => {
    setup(1);
    stop({ session_id: "d" }, ["--baseline"]);
    expect(stop({ session_id: "d", stop_hook_active: false }).status).toBe(0);
    touch("changed");
    expect(stop({ session_id: "d", stop_hook_active: false }).status).toBe(2);
  });

  it("removes the colour codes from what the agent reads", () => {
    writeFileSync(
      join(project, "test.sh"),
      "#!/bin/sh\nprintf '\\033[31mFound 1 error\\033[0m'\nexit 1\n",
      { mode: 0o755 },
    );
    const { stderr } = stop({ session_id: "f", stop_hook_active: false });
    expect(stderr).toContain("\nFound 1 error\n");
  });
});

// The commands of .agents/hooks.json, run from .agents/ as Antigravity CLI 1.6.1 does, with the
// messages recorded in #123. It ignores a hook that fails: every answer must be exit 0.
describe("Antigravity", () => {
  const hooks = JSON.parse(readFileSync(".agents/hooks.json", "utf8"))[
    "git-wrapped"
  ];
  const send = (handler, message) => {
    const { status, stdout } = spawnSync("sh", ["-c", handler.command], {
      cwd: join(project, ".agents"),
      input: typeof message === "string" ? message : JSON.stringify(message),
      encoding: "utf8",
      env: { ...process.env, TMPDIR: base },
    });
    expect(status).toBe(0);
    return stdout === "" ? null : JSON.parse(stdout);
  };
  const [{ matcher, hooks: handlers }] = hooks.PreToolUse;
  const call = (name, args) => {
    expect(name).toMatch(new RegExp(`^(${matcher})$`));
    const message = { cwd: project, toolCall: { name, args, id: "call_1" } };
    return send(handlers[0], message);
  };
  const setup = (code) =>
    writeFileSync(join(project, "test.sh"), `#!/bin/sh\nexit ${code}\n`, {
      mode: 0o755,
    });

  beforeAll(() => mkdirSync(join(project, ".agents"), { recursive: true }));

  it("denies what the guard refuses", () => {
    const shell = (CommandLine) => call("run_command", { CommandLine });
    expect(shell("git push origin x --force")).toMatchObject({
      decision: "deny",
      reason: expect.stringContaining("force push"),
    });
    expect(shell("git reset --hard HEAD")?.decision).toBe("deny");
    expect(shell("cat .env.local")?.decision).toBe("deny");
    const Path = join(project, "test.sh");
    const secret = { Path: join(project, ".env.local") };
    expect(call("read_file", secret)?.decision).toBe("deny");
    expect(call("edit_file", { Path })?.decision).toBe("deny");
    expect(call("write_file", { Path })?.decision).toBe("deny");
  });

  it("says nothing about the rest", () => {
    const Path = join(project, "src/a.ts");
    expect(call("run_command", { CommandLine: "git status" })).toBeNull();
    expect(call("edit_file", { Path })).toBeNull();
    expect(call("read_file", { Path: join(project, "test.sh") })).toBeNull();
  });

  it("denies when the guard cannot read the call, or cannot run", () => {
    expect(send(handlers[0], "{oops")?.decision).toBe("deny");
    const guardFile = join(project, ".claude/hooks/guard.mjs");
    const source = readFileSync(guardFile, "utf8");
    try {
      writeFileSync(guardFile, "syntax error");
      expect(send(handlers[0], {})?.decision).toBe("deny");
    } finally {
      writeFileSync(guardFile, source);
    }
  });

  it("sends the agent back once when test.sh fails", () => {
    const stop = (message) =>
      send(hooks.Stop[0], {
        conversationId: "agy",
        terminationReason: "NO_TOOL_CALL",
        continuationActive: false,
        ...message,
      });
    setup(1);
    expect(stop({ terminationReason: "USER_CANCELED" })).toBeNull();
    expect(stop()?.decision).toBe("continue");
    expect(stop({ continuationActive: true })?.decision).toBe("stop");
    setup(0);
    expect(stop()).toBeNull();
  });

  it("runs nothing when no file changed since the start", () => {
    setup(1);
    const session = { conversationId: "agy-2" };
    const first = { ...session, invocationNum: 0 };
    expect(send(hooks.PreInvocation[0], first)).toBeNull();
    expect(send(hooks.Stop[0], session)).toBeNull();
  });

  it("keeps the state of the start when the model is called again", () => {
    setup(1);
    const session = { conversationId: "agy-3" };
    send(hooks.PreInvocation[0], { ...session, invocationNum: 0 });
    writeFileSync(join(project, "a.txt"), "changed by agy-3");
    send(hooks.PreInvocation[0], { ...session, invocationNum: 1 });
    send(hooks.PreInvocation[0], { ...session, invocationNum: 0 });
    expect(send(hooks.Stop[0], session)?.decision).toBe("continue");
  });

  it("does not take a session already under way for its start", () => {
    setup(1);
    const session = { conversationId: "agy-4" };
    send(hooks.PreInvocation[0], { ...session, invocationNum: 3 });
    expect(send(hooks.Stop[0], session)?.decision).toBe("continue");
  });
});
