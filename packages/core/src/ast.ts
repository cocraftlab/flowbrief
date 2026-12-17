/** A 1-based line and column in the .flow source text. */
export interface SourcePosition {
  readonly line: number;
  readonly column: number;
}

/** Requirement priorities, in MoSCoW order. */
export const PRIORITIES = ["must", "should", "could"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** The four RACI letters: Responsible, Accountable, Consulted, Informed. */
export const RACI_LETTERS = ["R", "A", "C", "I"] as const;
export type RaciLetter = (typeof RACI_LETTERS)[number];

/** A unit of work done by one role. */
export interface Step {
  readonly kind: "step";
  readonly id: string;
  readonly label: string;
  readonly owner: string;
  readonly position: SourcePosition;
}

/** One answer of a decision and the node it leads to. */
export interface Branch {
  readonly answer: string;
  readonly target: string;
  readonly position: SourcePosition;
}

/** A question whose answers send the flow to different nodes. */
export interface Decision {
  readonly kind: "decision";
  readonly id: string;
  readonly question: string;
  readonly owner?: string;
  readonly branches: readonly Branch[];
  readonly position: SourcePosition;
}

/** Anything that appears as a box or diamond in the flowchart. */
export type FlowNode = Step | Decision;

/** Who is R, A, C and I for one node. Each letter can list several roles. */
export interface RaciEntry {
  readonly nodeId: string;
  readonly roles: Readonly<Record<RaciLetter, readonly string[]>>;
  readonly position: SourcePosition;
}

/** A requirement, optionally tied to one node. */
export interface Requirement {
  readonly id: string;
  readonly priority: Priority;
  readonly text: string;
  readonly nodeId?: string;
  readonly position: SourcePosition;
}

/** A reference to a node by id, with the position where the id was written. */
export interface NodeRef {
  readonly id: string;
  readonly position: SourcePosition;
}

/** A whole parsed .flow file. */
export interface Process {
  readonly name: string;
  readonly roles: readonly string[];
  /** Nodes in the order written. Steps link to the next node unless they are end nodes. */
  readonly nodes: readonly FlowNode[];
  /** Nodes listed on `end` lines. Nothing links after them. */
  readonly ends: readonly NodeRef[];
  readonly raci: readonly RaciEntry[];
  readonly requirements: readonly Requirement[];
}

/** Narrows a node to a decision. */
export function isDecision(node: FlowNode): node is Decision {
  return node.kind === "decision";
}

/** Finds a node by id, or returns undefined when no node has that id. */
export function findNode(process: Process, id: string): FlowNode | undefined {
  return process.nodes.find((node) => node.id === id);
}
