import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type Decision,
  type FlowNode,
  findNode,
  isDecision,
  PRIORITIES,
  type Priority,
  RACI_LETTERS,
  type RaciLetter,
} from "../src/index.js";
import { onboarding } from "./fixtures.js";

describe("findNode", () => {
  it("returns the node with the given id", () => {
    expect(findNode(onboarding, "scope")?.kind).toBe("step");
  });

  it("returns undefined for an unknown id", () => {
    expect(findNode(onboarding, "missing")).toBeUndefined();
  });
});

describe("isDecision", () => {
  it("is true only for decisions", () => {
    const kinds = onboarding.nodes.map((node) => isDecision(node));
    expect(kinds).toEqual([false, false, true, false, false]);
  });

  it("narrows the type so decision fields are available", () => {
    const node = findNode(onboarding, "fit");
    if (node === undefined || !isDecision(node)) {
      throw new Error("expected the fit decision");
    }
    expectTypeOf(node).toEqualTypeOf<Decision>();
    expect(node.branches.map((branch) => branch.target)).toEqual(["proposal", "decline"]);
  });
});

describe("type definitions", () => {
  it("derives unions from the constant lists", () => {
    expectTypeOf<Priority>().toEqualTypeOf<"must" | "should" | "could">();
    expectTypeOf<RaciLetter>().toEqualTypeOf<"R" | "A" | "C" | "I">();
    expect(PRIORITIES).toEqual(["must", "should", "could"]);
    expect(RACI_LETTERS).toEqual(["R", "A", "C", "I"]);
  });

  it("keeps FlowNode a closed union of steps and decisions", () => {
    expectTypeOf<FlowNode["kind"]>().toEqualTypeOf<"step" | "decision">();
  });
});
