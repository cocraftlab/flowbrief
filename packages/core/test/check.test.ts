import { describe, expect, it } from "vitest";
import { check } from "../src/index.js";
import { onboarding, onboardingSource } from "./fixtures.js";

describe("check", () => {
  it("parses and validates the README example without problems", () => {
    expect(check(onboardingSource)).toEqual({ process: onboarding, diagnostics: [] });
  });

  it("reports validation problems when every line parses", () => {
    const { diagnostics } = check(['process "T"', "roles: A", 'step s "S" by B'].join("\n"));
    expect(diagnostics.map((d) => d.message)).toEqual([
      'Unknown role "B" for step "s". Add it to the roles line or use one of: A',
    ]);
  });

  it("skips validation after a syntax error", () => {
    const { diagnostics } = check(
      ['process "T"', "roles: A", 'step s "S" by', "end s, missing"].join("\n"),
    );
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.position.line).toBe(3);
  });
});
