import { describe, expect, it } from "vitest";
import { EXIT, type Io, run, USAGE } from "../src/index.js";

const valid = [
  'process "Client onboarding"',
  "roles: Sales, Analyst",
  'step inquiry "Receive inquiry" by Sales',
  'step scope "Define scope" by Analyst',
  "end scope",
  "raci scope: R=Analyst A=Analyst",
  'req REQ-1 must "Scope is written down" for scope',
].join("\n");

/** Runs the CLI against in-memory files and collects everything it prints or writes. */
async function cli(args: string[], files: Record<string, string> = {}) {
  const written: Record<string, string> = {};
  let stdout = "";
  let stderr = "";
  const io: Io = {
    readFile: async (path) => {
      const text = files[path];
      if (text === undefined) {
        throw Object.assign(new Error("ENOENT"), { code: "ENOENT" });
      }
      return text;
    },
    writeFile: async (path, text) => {
      written[path] = text;
    },
    stdout: (text) => {
      stdout += text;
    },
    stderr: (text) => {
      stderr += text;
    },
  };
  const code = await run(args, io);
  return { code, stdout, stderr, written };
}

describe("flowbrief check", () => {
  it("reports a valid file", async () => {
    const result = await cli(["check", "a.flow"], { "a.flow": valid });
    expect(result).toMatchObject({
      code: EXIT.ok,
      stdout: "a.flow: no problems found (2 nodes)\n",
      stderr: "",
    });
  });

  it("lists problems with file, line and column", async () => {
    const result = await cli(["check", "a.flow"], { "a.flow": `${valid}\nstep x "X" by Salse` });
    expect(result.code).toBe(EXIT.problems);
    expect(result.stderr).toBe(
      'a.flow:8:1 Unknown role "Salse" for step "x". Add it to the roles line or use one of: Sales, Analyst\n1 problem found\n',
    );
  });

  it("explains a missing file", async () => {
    const result = await cli(["check", "nope.flow"]);
    expect(result.code).toBe(EXIT.usage);
    expect(result.stderr).toBe("Cannot read nope.flow: file not found\n");
  });
});

describe("flowbrief build", () => {
  it("prints the whole brief", async () => {
    const result = await cli(["build", "a.flow"], { "a.flow": valid });
    expect(result.code).toBe(EXIT.ok);
    expect(result.stdout).toContain("# Client onboarding\n\n## Flowchart\n\n```mermaid\n");
    expect(result.stdout).toContain("## RACI");
    expect(result.stdout).toContain("## Requirements");
  });

  it("prints only one part with --only", async () => {
    const result = await cli(["build", "a.flow", "--only", "raci"], { "a.flow": valid });
    expect(result.stdout).toBe(
      "| Step | Sales | Analyst |\n| --- | --- | --- |\n| Define scope |  | R, A |\n",
    );
  });

  it("writes to a file with --out", async () => {
    const result = await cli(["build", "a.flow", "-o", "brief.md"], { "a.flow": valid });
    expect(result.code).toBe(EXIT.ok);
    expect(result.stdout).toBe("Wrote brief.md\n");
    expect(result.written["brief.md"]).toContain("# Client onboarding");
  });

  it("writes nothing when the file has problems", async () => {
    const result = await cli(["build", "a.flow", "-o", "brief.md"], { "a.flow": "step" });
    expect(result.code).toBe(EXIT.problems);
    expect(result.written).toEqual({});
  });
});

describe("usage", () => {
  it("shows help with no arguments and with --help", async () => {
    expect((await cli([])).stdout).toBe(USAGE);
    expect((await cli(["--help"])).stdout).toBe(USAGE);
  });

  it.each([
    [["publish", "a.flow"], 'Unknown command "publish"'],
    [["check"], "Missing file: flowbrief check <file.flow>"],
    [["check", "a.flow", "b.flow"], 'Unexpected argument "b.flow"'],
    [["check", "a.flow", "--only", "raci"], "--out and --only only work with build"],
    [["build", "a.flow", "--only", "gantt"], 'Unknown part "gantt"'],
    [["build", "a.flow", "--colour"], "Unknown option '--colour'"],
  ])("rejects %j", async (args, message) => {
    const result = await cli(args, { "a.flow": valid });
    expect(result.code).toBe(EXIT.usage);
    expect(result.stderr).toContain(message);
  });
});
