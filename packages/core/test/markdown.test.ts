import { describe, expect, it } from "vitest";
import { escapeMarkdown } from "../src/index.js";

describe("escapeMarkdown", () => {
  it("escapes Markdown characters and keeps other languages", () => {
    expect(escapeMarkdown("a|b *c* _d_ `e` #1 見積もり")).toBe(
      "a\\|b \\*c\\* \\_d\\_ \\`e\\` \\#1 見積もり",
    );
  });

  it("turns line breaks into spaces", () => {
    expect(escapeMarkdown("one\ntwo")).toBe("one two");
  });
});
