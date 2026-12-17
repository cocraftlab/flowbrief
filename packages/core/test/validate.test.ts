import { describe, expect, it } from "vitest";
import { parse, validate } from "../src/index.js";
import { onboardingSource } from "./fixtures.js";

/** Parses a source that must be free of syntax errors, then validates it. */
function problems(...lines: string[]): string[] {
  const { process, diagnostics } = parse(lines.join("\n"));
  expect(diagnostics).toEqual([]);
  return validate(process).map((d) => `${d.position.line}:${d.position.column} ${d.message}`);
}

/** A small valid process; tests append one problem line at a time. */
const base = ['process "Test"', "roles: Sales, Lead", 'step a "A" by Sales', 'step b "B" by Lead'];

describe("validate", () => {
  it("accepts the README example", () => {
    expect(validate(parse(onboardingSource).process)).toEqual([]);
  });

  it("reports duplicate step ids with the first line", () => {
    expect(problems(...base, 'step a "Again" by Sales')).toEqual([
      '5:1 Duplicate id "a": it is already used on line 3',
    ]);
  });

  it("reports roles that are not on the roles line", () => {
    expect(problems(...base, 'step c "C" by Salse')).toEqual([
      '5:1 Unknown role "Salse" for step "c". Add it to the roles line or use one of: Sales, Lead',
    ]);
  });

  it("reports a missing roles line once, not once per step", () => {
    expect(problems('process "Test"', 'step a "A" by Sales', 'step b "B" by Lead')).toEqual([
      "1:1 Missing roles: add a line like roles: Sales, Analyst",
    ]);
  });

  it("checks decision branches", () => {
    expect(problems(...base, 'decide d "OK?"', "  yes -> a")).toEqual([
      '5:1 Decision "d" needs at least two branches: add indented lines like "yes -> next"',
    ]);
    expect(problems(...base, 'decide d "OK?"', "  yes -> a", "  yes -> b")).toEqual([
      '7:3 Decision "d" lists the answer "yes" twice',
    ]);
    expect(problems(...base, 'decide d "OK?"', "  yes -> a", "  no -> missing")).toEqual([
      '7:3 Unknown step "missing" in a branch of decision "d"',
    ]);
  });

  it("checks the end line and requirement links", () => {
    expect(problems(...base, "end b, c")).toEqual(['5:8 Unknown step "c" on the end line']);
    expect(
      problems(...base, 'req R1 must "X" for a', 'req R1 should "Y"', 'req R2 could "Z" for zz'),
    ).toEqual(['6:1 Duplicate requirement id "R1"', '7:1 Unknown step "zz" in requirement "R2"']);
  });

  it("checks raci lines", () => {
    expect(problems(...base, "raci a: R=Sales")).toEqual([
      '5:1 The raci line for "a" needs exactly one A (accountable role), found 0',
    ]);
    expect(problems(...base, "raci a: A=Sales, Lead")).toEqual([
      '5:1 The raci line for "a" needs exactly one A (accountable role), found 2',
    ]);
    expect(problems(...base, "raci a: A=Lead I=Boss", "raci a: A=Lead", "raci z: A=Lead")).toEqual([
      '5:1 Unknown role "Boss" in the raci line for "a". Add it to the roles line or use one of: Sales, Lead',
      '6:1 Step "a" has more than one raci line',
      '7:1 Unknown step "z" in a raci line',
    ]);
  });
});
