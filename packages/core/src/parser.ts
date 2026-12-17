import {
  type Branch,
  type FlowNode,
  type NodeRef,
  PRIORITIES,
  type Priority,
  type Process,
  RACI_LETTERS,
  type RaciEntry,
  type RaciLetter,
  type Requirement,
  type SourcePosition,
} from "./ast.js";
import { isValidId } from "./id.js";
import { type Diagnostic, lex, type SourceLine, type Token, type TokenKind } from "./lexer.js";

export interface ParseResult {
  /** Always present, so tools can show a partial result while the user is still typing. */
  readonly process: Process;
  /** Empty when the source is valid. Sorted by position. */
  readonly diagnostics: readonly Diagnostic[];
}

const STATEMENTS = ["process", "roles", "step", "decide", "end", "raci", "req"];

/** A problem on one line. Thrown inside a line, caught by `parse`, which then moves to the next line. */
class LineError extends Error {
  readonly position: SourcePosition;

  constructor(message: string, position: SourcePosition) {
    super(message);
    this.position = position;
  }
}

/** Reads the tokens of one line from left to right. */
class TokenReader {
  readonly #tokens: readonly Token[];
  readonly #line: number;
  #index = 0;

  constructor(line: SourceLine) {
    this.#tokens = line.tokens;
    this.#line = line.line;
  }

  peek(): Token | undefined {
    return this.#tokens[this.#index];
  }

  /** Consumes the next token if it has the given kind (and value, when given). */
  accept(kind: TokenKind, value?: string): Token | undefined {
    const token = this.peek();
    if (token?.kind === kind && (value === undefined || token.value === value)) {
      this.#index += 1;
      return token;
    }
    return undefined;
  }

  /** Consumes the next token, which must have the given kind. `what` describes it for the error. */
  expect(kind: TokenKind, what: string, value?: string): Token {
    const token = this.accept(kind, value);
    if (token === undefined) {
      throw this.#unexpected(`Expected ${what}`);
    }
    return token;
  }

  /** Consumes an id token, such as a step id or a role name. */
  idToken(what: string): Token {
    const token = this.expect("word", what);
    if (!isValidId(token.value)) {
      throw new LineError(
        `"${token.value}" is not a valid ${what}: start with a letter, then use letters, digits, "-" or "_"`,
        token.position,
      );
    }
    return token;
  }

  /** Consumes an id and returns its text. */
  id(what: string): string {
    return this.idToken(what).value;
  }

  /** Consumes one or more id tokens separated by commas. */
  idTokenList(what: string): Token[] {
    const tokens = [this.idToken(what)];
    while (this.accept("comma")) {
      tokens.push(this.idToken(what));
    }
    return tokens;
  }

  /** Consumes one or more ids separated by commas and returns their text. */
  idList(what: string): string[] {
    return this.idTokenList(what).map((token) => token.value);
  }

  /** Fails if anything is left on the line. */
  end(): void {
    const token = this.peek();
    if (token !== undefined) {
      throw new LineError(`Unexpected "${token.value}" at the end of the line`, token.position);
    }
  }

  #unexpected(message: string): LineError {
    const found = this.peek();
    if (found !== undefined) {
      return new LineError(`${message}, found "${found.value}"`, found.position);
    }
    const previous = this.#tokens[this.#index - 1];
    return new LineError(
      previous === undefined ? message : `${message} after "${previous.value}"`,
      previous?.position ?? { line: this.#line, column: 1 },
    );
  }
}

function isPriority(value: string): value is Priority {
  return (PRIORITIES as readonly string[]).includes(value);
}

function isRaciLetter(value: string): value is RaciLetter {
  return (RACI_LETTERS as readonly string[]).includes(value);
}

/**
 * Parses .flow source text into a Process.
 * Each line is parsed on its own, so one mistake does not hide the next one.
 */
export function parse(source: string): ParseResult {
  const lexed = lex(source);
  const diagnostics: Diagnostic[] = [...lexed.diagnostics];
  const brokenLines = new Set(lexed.diagnostics.map((diagnostic) => diagnostic.position.line));

  let name: string | undefined;
  let rolesSeen = false;
  const roles: string[] = [];
  const nodes: FlowNode[] = [];
  const ends: NodeRef[] = [];
  const raci: RaciEntry[] = [];
  const requirements: Requirement[] = [];
  /** Branches of the decision above, while its indented lines are being read. */
  let branches: Branch[] | undefined;

  for (const line of lexed.lines) {
    const first = line.tokens[0];

    if (brokenLines.has(line.line)) {
      // The lexer already reported this line. A broken decide still owns its branch lines.
      if (!line.indented) {
        branches = first?.value === "decide" ? [] : undefined;
      }
      continue;
    }

    const reader = new TokenReader(line);
    try {
      if (line.indented) {
        if (branches === undefined) {
          throw new LineError(
            "Indented lines are only allowed under a decide statement",
            first?.position ?? { line: line.line, column: 1 },
          );
        }
        branches.push(parseBranch(reader));
        continue;
      }

      branches = undefined;
      const keyword = reader.expect("word", "a statement");

      switch (keyword.value) {
        case "process": {
          const value = reader.expect("string", 'a quoted name, like "Client onboarding"').value;
          reader.end();
          if (name !== undefined) {
            throw new LineError("Only one process line is allowed", keyword.position);
          }
          name = value;
          break;
        }

        case "roles": {
          reader.expect("colon", '":"');
          const list = reader.idList("role name");
          reader.end();
          if (rolesSeen) {
            throw new LineError("Only one roles line is allowed", keyword.position);
          }
          rolesSeen = true;
          roles.push(...list);
          break;
        }

        case "step": {
          const id = reader.id("step id");
          const label = reader.expect("string", "a quoted label").value;
          reader.expect("word", '"by"', "by");
          const owner = reader.id("role name");
          reader.end();
          nodes.push({ kind: "step", id, label, owner, position: keyword.position });
          break;
        }

        case "decide": {
          branches = [];
          const id = reader.id("decision id");
          const question = reader.expect("string", "a quoted question").value;
          const owner = reader.accept("word", "by") ? reader.id("role name") : undefined;
          reader.end();
          nodes.push({
            kind: "decision",
            id,
            question,
            ...(owner === undefined ? {} : { owner }),
            branches,
            position: keyword.position,
          });
          break;
        }

        case "end": {
          const refs = reader.idTokenList("step id");
          reader.end();
          ends.push(...refs.map((token) => ({ id: token.value, position: token.position })));
          break;
        }

        case "raci": {
          raci.push(parseRaci(reader, keyword.position));
          break;
        }

        case "req": {
          requirements.push(parseRequirement(reader, keyword.position));
          break;
        }

        default:
          throw new LineError(
            `Unknown statement "${keyword.value}". Use one of: ${STATEMENTS.join(", ")}`,
            keyword.position,
          );
      }
    } catch (error) {
      if (!(error instanceof LineError)) {
        throw error;
      }
      diagnostics.push({ message: error.message, position: error.position });
    }
  }

  if (name === undefined) {
    diagnostics.push({
      message: 'Missing process name: add a line like process "Client onboarding"',
      position: { line: 1, column: 1 },
    });
  }

  diagnostics.sort(
    (a, b) => a.position.line - b.position.line || a.position.column - b.position.column,
  );

  return {
    process: { name: name ?? "", roles, nodes, ends, raci, requirements },
    diagnostics,
  };
}

/** Parses an indented line such as `yes -> proposal`. */
function parseBranch(reader: TokenReader): Branch {
  const answer =
    reader.accept("word") ??
    reader.accept("string") ??
    reader.expect("word", "an answer, like yes or no");
  reader.expect("arrow", '"->"');
  const target = reader.id("target id");
  reader.end();
  return { answer: answer.value, target, position: answer.position };
}

/** Parses `raci scope: R=Analyst A=Lead C=Client, Legal I=Developer`. */
function parseRaci(reader: TokenReader, position: SourcePosition): RaciEntry {
  const nodeId = reader.id("step id");
  reader.expect("colon", '":"');
  const roles: Record<RaciLetter, string[]> = { R: [], A: [], C: [], I: [] };
  const seen = new Set<RaciLetter>();

  do {
    const letter = reader.expect("word", "a RACI letter (R, A, C or I)");
    if (!isRaciLetter(letter.value)) {
      throw new LineError(
        `"${letter.value}" is not a RACI letter. Use R, A, C or I`,
        letter.position,
      );
    }
    if (seen.has(letter.value)) {
      throw new LineError(
        `"${letter.value}" appears twice. List all its roles once, separated by commas`,
        letter.position,
      );
    }
    seen.add(letter.value);
    reader.expect("equals", '"="');
    roles[letter.value].push(...reader.idList("role name"));
  } while (reader.peek() !== undefined);

  return { nodeId, roles, position };
}

/** Parses `req REQ-1 must "Text" for proposal`. */
function parseRequirement(reader: TokenReader, position: SourcePosition): Requirement {
  const id = reader.id("requirement id");
  const priority = reader.expect("word", "a priority (must, should or could)");
  if (!isPriority(priority.value)) {
    throw new LineError(
      `"${priority.value}" is not a priority. Use must, should or could`,
      priority.position,
    );
  }
  const text = reader.expect("string", "quoted requirement text").value;
  const nodeId = reader.accept("word", "for") ? reader.id("step id") : undefined;
  reader.end();
  return {
    id,
    priority: priority.value,
    text,
    ...(nodeId === undefined ? {} : { nodeId }),
    position,
  };
}
