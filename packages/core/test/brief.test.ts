import { describe, expect, it } from "vitest";
import { parse, toBrief } from "../src/index.js";
import { onboarding } from "./fixtures.js";

describe("toBrief", () => {
  it("puts all three outputs in one document", () => {
    const brief = toBrief(onboarding);
    expect(brief.startsWith("# Client onboarding\n\n## Flowchart\n\n```mermaid\n---\n")).toBe(true);
    expect(brief).toContain('  n2 -->|"no"| n4\n```\n\n## RACI\n\n| Step | Sales |');
    expect(brief).toContain("| Define scope |  | R, A | C |\n\n## Requirements\n\n- [ ] **REQ-1**");
    expect(brief.endsWith("(must, step: Send proposal)\n")).toBe(true);
  });

  it("leaves out empty sections", () => {
    const { process } = parse(['process "T"', "roles: A", 'step s "S" by A'].join("\n"));
    const brief = toBrief(process);
    expect(brief).not.toContain("## RACI");
    expect(brief).not.toContain("## Requirements");
  });
});
