import type { SourcePosition } from "./ast.js";

export type TokenKind = "word" | "string" | "arrow" | "colon" | "comma" | "equals";

/** One meaningful piece of a line, such as a keyword, a quoted label or a symbol. */
export interface Token {
  readonly kind: TokenKind;
  readonly value: string;
  readonly position: SourcePosition;
}

/** The tokens of one non-empty line. Indented lines belong to the statement above them. */
export interface SourceLine {
  readonly line: number;
  readonly indented: boolean;
  readonly tokens: readonly Token[];
}

/** A problem found in the source, reported with its position. */
export interface Diagnostic {
  readonly message: string;
  readonly position: SourcePosition;
}

export interface LexResult {
  readonly lines: readonly SourceLine[];
  readonly diagnostics: readonly Diagnostic[];
}

const WORD_CHAR = /[A-Za-z0-9_-]/;
const SYMBOLS: Readonly<Record<string, TokenKind>> = {
  ":": "colon",
  ",": "comma",
  "=": "equals",
};

/**
 * Splits .flow source text into lines of tokens.
 * Blank lines and comments (from "#" to the end of the line) are dropped.
 * Lexing continues after an error so every problem is reported in one pass.
 */
export function lex(source: string): LexResult {
  const lines: SourceLine[] = [];
  const diagnostics: Diagnostic[] = [];
  const text = source.startsWith("\uFEFF") ? source.slice(1) : source;

  text.split(/\r?\n/).forEach((lineText, index) => {
    const line = index + 1;
    const tokens = lexLine(lineText, line, diagnostics);
    if (tokens.length > 0) {
      lines.push({ line, indented: /^[ \t]/.test(lineText), tokens });
    }
  });

  return { lines, diagnostics };
}

function lexLine(text: string, line: number, diagnostics: Diagnostic[]): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  while (index < text.length) {
    const char = text.charAt(index);
    const position = { line, column: index + 1 };

    if (char === " " || char === "\t") {
      index += 1;
    } else if (char === "#") {
      break;
    } else if (char === '"') {
      const result = readString(text, index);
      if (result === undefined) {
        diagnostics.push({ message: 'Unterminated string: add a closing quote (")', position });
        break;
      }
      tokens.push({ kind: "string", value: result.value, position });
      index = result.end;
    } else if (char === "-" && text.charAt(index + 1) === ">") {
      tokens.push({ kind: "arrow", value: "->", position });
      index += 2;
    } else if (SYMBOLS[char] !== undefined) {
      tokens.push({ kind: SYMBOLS[char], value: char, position });
      index += 1;
    } else if (WORD_CHAR.test(char)) {
      const end = readWordEnd(text, index);
      tokens.push({ kind: "word", value: text.slice(index, end), position });
      index = end;
    } else {
      diagnostics.push({
        message: `Unexpected character "${char}". Put labels and names with special characters in quotes`,
        position,
      });
      break;
    }
  }

  return tokens;
}

/** Reads a quoted string starting at `start`. Supports \" and \\ escapes. */
function readString(text: string, start: number): { value: string; end: number } | undefined {
  let value = "";
  let index = start + 1;

  while (index < text.length) {
    const char = text.charAt(index);
    if (char === '"') {
      return { value, end: index + 1 };
    }
    if (char === "\\" && (text.charAt(index + 1) === '"' || text.charAt(index + 1) === "\\")) {
      value += text.charAt(index + 1);
      index += 2;
    } else {
      value += char;
      index += 1;
    }
  }

  return undefined;
}

/** Finds where a word ends. A "-" followed by ">" starts an arrow, so it ends the word. */
function readWordEnd(text: string, start: number): number {
  let end = start;
  while (end < text.length && WORD_CHAR.test(text.charAt(end))) {
    if (text.charAt(end) === "-" && text.charAt(end + 1) === ">") {
      break;
    }
    end += 1;
  }
  return end;
}
