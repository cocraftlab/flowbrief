import { describe, expect, it } from "vitest";
import { lex } from "../src/lexer.js";

/** Returns each line's tokens as "kind:value" strings, which keeps expectations short. */
function summary(source: string): string[][] {
  return lex(source).lines.map((line) =>
    line.tokens.map((token) => `${token.kind}:${token.value}`),
  );
}

describe("lex", () => {
  it("reads words, strings and symbols", () => {
    expect(summary('step scope "Define scope" by Analyst')).toEqual([
      ["word:step", "word:scope", "string:Define scope", "word:by", "word:Analyst"],
    ]);
    expect(summary("raci scope: R=Analyst A=Analyst, Client")).toEqual([
      [
        "word:raci",
        "word:scope",
        "colon::",
        "word:R",
        "equals:=",
        "word:Analyst",
        "word:A",
        "equals:=",
        "word:Analyst",
        "comma:,",
        "word:Client",
      ],
    ]);
  });

  it("keeps hyphens inside words but splits arrows", () => {
    expect(summary("req REQ-1 must")).toEqual([["word:req", "word:REQ-1", "word:must"]]);
    expect(summary("  yes->proposal")).toEqual([["word:yes", "arrow:->", "word:proposal"]]);
    expect(summary("  no -> decline")).toEqual([["word:no", "arrow:->", "word:decline"]]);
  });

  it("allows any language and escapes inside strings", () => {
    expect(summary('step a "見積もりを送る" by Sales')[0]).toContain("string:見積もりを送る");
    expect(summary('step a "Say \\"hi\\" \\\\ bye" by Sales')[0]).toContain(
      'string:Say "hi" \\ bye',
    );
  });

  it("drops blank lines and comments", () => {
    const result = lex('# a comment\n\nstep a "A # not a comment" by Sales # trailing\n   \n');
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]?.line).toBe(3);
    expect(result.lines[0]?.tokens.map((token) => token.value)).toEqual([
      "step",
      "a",
      "A # not a comment",
      "by",
      "Sales",
    ]);
  });

  it("marks indented lines and records positions", () => {
    const result = lex('decide fit "Good fit?"\n  yes -> proposal\n\tno -> decline');
    expect(result.lines.map((line) => line.indented)).toEqual([false, true, true]);
    expect(result.lines[1]?.tokens[0]?.position).toEqual({ line: 2, column: 3 });
    expect(result.lines[2]?.tokens[2]?.position).toEqual({ line: 3, column: 8 });
  });

  it("handles Windows line endings and a byte order mark", () => {
    const result = lex('\uFEFFprocess "A"\r\nroles: Sales\r\n');
    expect(result.diagnostics).toEqual([]);
    expect(result.lines.map((line) => line.line)).toEqual([1, 2]);
    expect(result.lines[0]?.tokens[0]?.position).toEqual({ line: 1, column: 1 });
  });

  it("reports an unterminated string and keeps going", () => {
    const result = lex('step a "Open label by Sales\nstep b "B" by Sales');
    expect(result.diagnostics).toEqual([
      { message: 'Unterminated string: add a closing quote (")', position: { line: 1, column: 8 } },
    ]);
    expect(result.lines.map((line) => line.line)).toEqual([1, 2]);
  });

  it("reports unexpected characters outside strings", () => {
    const result = lex("roles: Sales, 営業");
    expect(result.diagnostics[0]?.position).toEqual({ line: 1, column: 15 });
    expect(result.diagnostics[0]?.message).toContain('Unexpected character "営"');
  });
});
