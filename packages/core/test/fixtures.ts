import type { Process, SourcePosition } from "../src/index.js";

/** Builds a position on a given line, column 1. */
export const at = (line: number): SourcePosition => ({ line, column: 1 });

/** The client onboarding example from the README, built by hand. */
export const onboarding: Process = {
  name: "Client onboarding",
  roles: ["Sales", "Analyst", "Client"],
  nodes: [
    { kind: "step", id: "inquiry", label: "Receive inquiry", owner: "Sales", position: at(4) },
    { kind: "step", id: "scope", label: "Define scope", owner: "Analyst", position: at(5) },
    {
      kind: "decision",
      id: "fit",
      question: "Good fit?",
      owner: "Analyst",
      branches: [
        { answer: "yes", target: "proposal", position: at(7) },
        { answer: "no", target: "decline", position: at(8) },
      ],
      position: at(6),
    },
    { kind: "step", id: "proposal", label: "Send proposal", owner: "Sales", position: at(9) },
    { kind: "step", id: "decline", label: "Send polite decline", owner: "Sales", position: at(10) },
  ],
  endIds: ["proposal", "decline"],
  raci: [
    {
      nodeId: "scope",
      roles: { R: ["Analyst"], A: ["Analyst"], C: ["Client"], I: [] },
      position: at(13),
    },
  ],
  requirements: [
    {
      id: "REQ-1",
      priority: "must",
      text: "Proposal states a fixed number of revisions",
      nodeId: "proposal",
      position: at(15),
    },
  ],
};
