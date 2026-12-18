import { describe, expect, it } from "vitest";
import { parse, toMermaid } from "../src/index.js";
import { onboarding } from "./fixtures.js";

describe("toMermaid", () => {
  it("draws the README example", () => {
    expect(toMermaid(onboarding)).toBe(
      [
        "---",
        'title: "Client onboarding"',
        "---",
        "flowchart TD",
        '  n0["Receive inquiry"]',
        '  n1["Define scope"]',
        '  n2{"Good fit?"}',
        '  n3(["Send proposal"])',
        '  n4(["Send polite decline"])',
        "  n0 --> n1",
        "  n1 --> n2",
        '  n2 -->|"yes"| n3',
        '  n2 -->|"no"| n4',
        "",
      ].join("\n"),
    );
  });

  it("escapes double quotes and keeps other languages", () => {
    const { process } = parse(
      ['process "Say \\"hi\\""', 'step a "見積もりを送る" by Sales', "end a"].join("\n"),
    );
    const output = toMermaid(process);
    expect(output).toContain('title: "Say #quot;hi#quot;"');
    expect(output).toContain('n0(["見積もりを送る"])');
  });

  it("uses safe keys even when an id is a Mermaid keyword", () => {
    const { process } = parse(['process "T"', 'step end "Finish" by A'].join("\n"));
    expect(toMermaid(process)).toContain('  n0["Finish"]');
  });
});
