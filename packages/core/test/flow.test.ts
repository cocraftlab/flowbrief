import { describe, expect, it } from "vitest";
import { edges, parse } from "../src/index.js";
import { onboarding } from "./fixtures.js";

describe("edges", () => {
  it("links steps in order, branches decisions and stops at end steps", () => {
    expect(edges(onboarding)).toEqual([
      { from: "inquiry", to: "scope" },
      { from: "scope", to: "fit" },
      { from: "fit", to: "proposal", label: "yes" },
      { from: "fit", to: "decline", label: "no" },
    ]);
  });

  it("does not link a decision to the node written after it", () => {
    const { process } = parse(
      ['process "T"', 'decide d "OK?"', "  yes -> a", "  no -> b", 'step a "A" by X'].join("\n"),
    );
    expect(edges(process).filter((edge) => edge.from === "d")).toHaveLength(2);
  });

  it("allows a branch to loop back to an earlier step", () => {
    const { process } = parse(
      [
        'process "Review"',
        'step draft "Write draft" by Writer',
        'decide ok "Approved?" by Lead',
        "  yes -> publish",
        "  no -> draft",
        'step publish "Publish" by Writer',
        "end publish",
      ].join("\n"),
    );
    expect(edges(process)).toContainEqual({ from: "ok", to: "draft", label: "no" });
    expect(edges(process).some((edge) => edge.from === "publish")).toBe(false);
  });
});
