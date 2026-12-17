import type { Process, SourcePosition } from "../src/index.js";

/** Builds a source position. Column 1 unless given. */
export const at = (line: number, column = 1): SourcePosition => ({ line, column });

/** The client onboarding example from the README, as .flow source text. */
export const onboardingSource = [
  'process "Client onboarding"',
  "roles: Sales, Analyst, Client",
  "",
  'step inquiry "Receive inquiry" by Sales',
  'step scope "Define scope" by Analyst',
  'decide fit "Good fit?" by Analyst',
  "  yes -> proposal",
  "  no -> decline",
  'step proposal "Send proposal" by Sales',
  'step decline "Send polite decline" by Sales',
  "end proposal, decline",
  "",
  "raci scope: R=Analyst A=Analyst C=Client",
  'req REQ-1 must "Proposal states a fixed number of revisions" for proposal',
  "",
].join("\n");

/** The same example, built by hand. Parsing `onboardingSource` must give exactly this. */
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
        { answer: "yes", target: "proposal", position: at(7, 3) },
        { answer: "no", target: "decline", position: at(8, 3) },
      ],
      position: at(6),
    },
    { kind: "step", id: "proposal", label: "Send proposal", owner: "Sales", position: at(9) },
    { kind: "step", id: "decline", label: "Send polite decline", owner: "Sales", position: at(10) },
  ],
  ends: [
    { id: "proposal", position: at(11, 5) },
    { id: "decline", position: at(11, 15) },
  ],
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
      position: at(14),
    },
  ],
};
