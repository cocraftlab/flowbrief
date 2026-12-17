import { describe, expect, it } from "vitest";
import { parse } from "../src/index.js";
import { onboarding, onboardingSource } from "./fixtures.js";

/** Returns "line:column message" for each diagnostic, which keeps expectations readable. */
function problems(source: string): string[] {
  return parse(source).diagnostics.map(
    (d) => `${d.position.line}:${d.position.column} ${d.message}`,
  );
}

/** Prefixes a body with a valid process line, so tests can focus on one statement. */
const withName = (...lines: string[]): string => ['process "Test"', ...lines].join("\n");

describe("parse: valid input", () => {
  it("turns the README example into the onboarding model", () => {
    const result = parse(onboardingSource);
    expect(result.diagnostics).toEqual([]);
    expect(result.process).toEqual(onboarding);
  });

  it("leaves optional fields out instead of setting them to undefined", () => {
    const { process, diagnostics } = parse(
      withName('decide ok "OK?"', "  yes -> a", 'req R1 could "Nice to have"'),
    );
    expect(diagnostics).toEqual([]);
    expect(process.nodes[0]).not.toHaveProperty("owner");
    expect(process.requirements[0]).not.toHaveProperty("nodeId");
  });

  it("accepts quoted answers and several roles per RACI letter", () => {
    const { process, diagnostics } = parse(
      withName(
        'decide pay "Payment method?"',
        '  "Bank transfer" -> invoice',
        "raci invoice: R=Sales, Finance A=Lead",
      ),
    );
    expect(diagnostics).toEqual([]);
    expect(process.nodes[0]).toMatchObject({ branches: [{ answer: "Bank transfer" }] });
    expect(process.raci[0]?.roles).toEqual({ R: ["Sales", "Finance"], A: ["Lead"], C: [], I: [] });
  });
});

describe("parse: errors", () => {
  it("reports a missing process name", () => {
    expect(problems("roles: Sales")).toEqual([
      '1:1 Missing process name: add a line like process "Client onboarding"',
    ]);
  });

  it("reports unknown statements with the valid list", () => {
    expect(problems(withName('stpe a "A" by Sales'))).toEqual([
      '2:1 Unknown statement "stpe". Use one of: process, roles, step, decide, end, raci, req',
    ]);
  });

  it("says what was expected and where", () => {
    expect(problems(withName('step scope "Define scope" Analyst'))).toEqual([
      '2:27 Expected "by", found "Analyst"',
    ]);
    expect(problems(withName("step scope"))).toEqual(['2:6 Expected a quoted label after "scope"']);
    expect(problems(withName('step 1st "First" by Sales'))).toEqual([
      '2:6 "1st" is not a valid step id: start with a letter, then use letters, digits, "-" or "_"',
    ]);
  });

  it("rejects indented lines outside a decision", () => {
    expect(problems(withName('step a "A" by Sales', "  yes -> b"))).toEqual([
      "3:3 Indented lines are only allowed under a decide statement",
    ]);
  });

  it("checks RACI letters and priorities", () => {
    expect(problems(withName("raci a: X=Sales"))).toEqual([
      '2:9 "X" is not a RACI letter. Use R, A, C or I',
    ]);
    expect(problems(withName("raci a: R=Sales R=Lead"))).toEqual([
      '2:17 "R" appears twice. List all its roles once, separated by commas',
    ]);
    expect(problems(withName('req R1 urgent "Fast"'))).toEqual([
      '2:8 "urgent" is not a priority. Use must, should or could',
    ]);
  });

  it("rejects a second process line and leftovers at the end of a line", () => {
    expect(problems(withName('process "Again"'))).toEqual(["2:1 Only one process line is allowed"]);
    expect(problems(withName("end a, b c"))).toEqual([
      '2:10 Unexpected "c" at the end of the line',
    ]);
  });

  it("reports every problem in one pass and still returns the valid parts", () => {
    const result = parse(
      withName('step a "A" by Sales', "step b", 'step c "C" by Sales', 'reqq R1 must "X"'),
    );
    expect(result.diagnostics.map((d) => d.position.line)).toEqual([3, 5]);
    expect(result.process.nodes.map((node) => node.id)).toEqual(["a", "c"]);
  });

  it("does not pile extra errors on a line the lexer already rejected", () => {
    expect(problems(withName('decide fit "Good fit?', "  yes -> a", "  no -> b"))).toEqual([
      '2:12 Unterminated string: add a closing quote (")',
    ]);
  });
});
