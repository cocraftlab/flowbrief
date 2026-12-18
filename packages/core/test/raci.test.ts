import { describe, expect, it } from "vitest";
import { parse, toRaciTable } from "../src/index.js";
import { onboarding } from "./fixtures.js";

describe("toRaciTable", () => {
  it("draws the README example", () => {
    expect(toRaciTable(onboarding)).toBe(
      [
        "| Step | Sales | Analyst | Client |",
        "| --- | --- | --- | --- |",
        "| Define scope |  | R, A | C |",
        "",
      ].join("\n"),
    );
  });

  it("orders rows by step, not by raci line, and includes decisions", () => {
    const { process } = parse(
      [
        'process "T"',
        "roles: Lead, Dev",
        'step a "Build" by Dev',
        'decide ok "Ship it?" by Lead',
        "  yes -> a",
        "  no -> a",
        "raci ok: A=Lead I=Dev",
        "raci a: R=Dev A=Lead",
      ].join("\n"),
    );
    const rows = toRaciTable(process).trimEnd().split("\n").slice(2);
    expect(rows).toEqual(["| Build | A | R |", "| Ship it? | A | I |"]);
  });

  it("escapes characters that would break the table", () => {
    const { process } = parse(
      ['process "T"', "roles: A", 'step s "Yes | No" by A', "raci s: R=A A=A"].join("\n"),
    );
    expect(toRaciTable(process)).toContain("| Yes \\| No | R, A |");
  });

  it("returns an empty string when there are no raci lines", () => {
    const { process } = parse(['process "T"', "roles: A", 'step s "S" by A'].join("\n"));
    expect(toRaciTable(process)).toBe("");
  });
});
