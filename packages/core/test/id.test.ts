import { describe, expect, it } from "vitest";
import { isValidId } from "../src/index.js";

describe("isValidId", () => {
  it.each(["scope", "REQ-1", "step_2", "a"])("accepts %s", (id) => {
    expect(isValidId(id)).toBe(true);
  });

  it.each(["", "1step", "-scope", "has space", "dot.id", "ステップ"])("rejects %j", (id) => {
    expect(isValidId(id)).toBe(false);
  });
});
