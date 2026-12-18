import { describe, expect, it } from "vitest";
import { parse, toRequirementsChecklist } from "../src/index.js";
import { onboarding } from "./fixtures.js";

describe("toRequirementsChecklist", () => {
  it("lists the README example", () => {
    expect(toRequirementsChecklist(onboarding)).toBe(
      "- [ ] **REQ-1** Proposal states a fixed number of revisions (must, step: Send proposal)\n",
    );
  });

  it("keeps the written order and leaves out the step when none is given", () => {
    const { process } = parse(
      [
        'process "T"',
        "roles: A",
        'step s "Send" by A',
        'req R-2 could "Nice to have"',
        'req R-1 should "Use the template" for s',
      ].join("\n"),
    );
    expect(toRequirementsChecklist(process)).toBe(
      [
        "- [ ] **R-2** Nice to have (could)",
        "- [ ] **R-1** Use the template (should, step: Send)",
        "",
      ].join("\n"),
    );
  });

  it("escapes Markdown in requirement text", () => {
    const { process } = parse(['process "T"', 'req R-1 must "Use *bold* [links]"'].join("\n"));
    expect(toRequirementsChecklist(process)).toContain("Use \\*bold\\* \\[links\\]");
  });

  it("returns an empty string when there are no requirements", () => {
    const { process } = parse(['process "T"', "roles: A", 'step s "S" by A'].join("\n"));
    expect(toRequirementsChecklist(process)).toBe("");
  });
});
