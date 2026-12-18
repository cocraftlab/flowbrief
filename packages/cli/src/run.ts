import { parseArgs } from "node:util";
import {
  type CheckResult,
  check,
  type Process,
  toBrief,
  toMermaid,
  toRaciTable,
  toRequirementsChecklist,
} from "@flowbrief/core";

export const VERSION = "0.0.0";

/** Everything the CLI does to the outside world, so tests can run it without real files. */
export interface Io {
  readFile(path: string): Promise<string>;
  writeFile(path: string, text: string): Promise<void>;
  stdout(text: string): void;
  stderr(text: string): void;
}

/** Exit codes: 0 success, 1 problems in the .flow file, 2 wrong usage or unreadable file. */
export const EXIT = { ok: 0, problems: 1, usage: 2 } as const;

const OUTPUTS: Readonly<Record<string, (process: Process) => string>> = {
  flowchart: toMermaid,
  raci: toRaciTable,
  requirements: toRequirementsChecklist,
};

export const USAGE = `Usage:
  flowbrief check <file.flow>
  flowbrief build <file.flow> [--out <file.md>] [--only flowchart|raci|requirements]

Commands:
  check   Report syntax and validation problems with their line and column.
  build   Check the file, then write a Markdown brief with all three outputs.

Options:
  -o, --out <file>   Write the result to a file instead of the screen.
      --only <part>  Write only the flowchart (Mermaid), the raci table or the requirements.
  -h, --help         Show this help.
  -v, --version      Show the version.
`;

/** Runs the CLI with the given arguments (without "node" and the script path). */
export async function run(args: readonly string[], io: Io): Promise<number> {
  let parsed: ReturnType<typeof parseOptions>;
  try {
    parsed = parseOptions(args);
  } catch (error) {
    return usageError(io, error instanceof Error ? error.message : String(error));
  }
  const { values, positionals } = parsed;

  if (values.help === true) {
    io.stdout(USAGE);
    return EXIT.ok;
  }
  if (values.version === true) {
    io.stdout(`${VERSION}\n`);
    return EXIT.ok;
  }

  const [command, file, ...extra] = positionals;
  if (command === undefined) {
    io.stdout(USAGE);
    return EXIT.ok;
  }
  if (command !== "check" && command !== "build") {
    return usageError(io, `Unknown command "${command}"`);
  }
  if (file === undefined) {
    return usageError(io, `Missing file: flowbrief ${command} <file.flow>`);
  }
  if (extra.length > 0) {
    return usageError(io, `Unexpected argument "${extra[0]}"`);
  }
  if (command === "check" && (values.out !== undefined || values.only !== undefined)) {
    return usageError(io, "--out and --only only work with build");
  }
  const generate = values.only === undefined ? toBrief : OUTPUTS[values.only];
  if (generate === undefined) {
    return usageError(io, `Unknown part "${values.only}": use flowchart, raci or requirements`);
  }

  let source: string;
  try {
    source = await io.readFile(file);
  } catch (error) {
    io.stderr(`Cannot read ${file}: ${describe(error)}\n`);
    return EXIT.usage;
  }

  const result = check(source);
  if (result.diagnostics.length > 0) {
    io.stderr(formatDiagnostics(file, result));
    return EXIT.problems;
  }

  if (command === "check") {
    const steps = result.process.nodes.length;
    io.stdout(`${file}: no problems found (${steps} ${steps === 1 ? "node" : "nodes"})\n`);
    return EXIT.ok;
  }

  const output = generate(result.process);
  if (values.out === undefined) {
    io.stdout(output);
    return EXIT.ok;
  }
  try {
    await io.writeFile(values.out, output);
  } catch (error) {
    io.stderr(`Cannot write ${values.out}: ${describe(error)}\n`);
    return EXIT.usage;
  }
  io.stdout(`Wrote ${values.out}\n`);
  return EXIT.ok;
}

function parseOptions(args: readonly string[]) {
  return parseArgs({
    args: [...args],
    allowPositionals: true,
    strict: true,
    options: {
      out: { type: "string", short: "o" },
      only: { type: "string" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
}

/** One line per problem, as file:line:column message, which editors can turn into links. */
export function formatDiagnostics(file: string, result: CheckResult): string {
  const lines = result.diagnostics.map(
    (d) => `${file}:${d.position.line}:${d.position.column} ${d.message}`,
  );
  const count = lines.length;
  lines.push(`${count} ${count === 1 ? "problem" : "problems"} found`);
  return `${lines.join("\n")}\n`;
}

function usageError(io: Io, message: string): number {
  io.stderr(`${message}\n\n${USAGE}`);
  return EXIT.usage;
}

function describe(error: unknown): string {
  if (error instanceof Error && "code" in error && error.code === "ENOENT") {
    return "file not found";
  }
  return error instanceof Error ? error.message : String(error);
}
