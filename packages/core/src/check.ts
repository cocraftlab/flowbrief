import type { Process } from "./ast.js";
import type { Diagnostic } from "./lexer.js";
import { parse } from "./parser.js";
import { validate } from "./validate.js";

export interface CheckResult {
  readonly process: Process;
  /** Syntax errors if any line failed to parse, otherwise the validation problems. */
  readonly diagnostics: readonly Diagnostic[];
}

/**
 * Parses .flow source text and, when every line parsed, validates the whole process.
 * This is the safe way to run both steps: validation is skipped after a syntax error, because
 * a line that failed to parse would make references to it look unknown.
 */
export function check(source: string): CheckResult {
  const parsed = parse(source);
  if (parsed.diagnostics.length > 0) {
    return parsed;
  }
  return { process: parsed.process, diagnostics: validate(parsed.process) };
}
