import { isDecision, type Process } from "./ast.js";

/** An arrow in the flowchart, from one node to another, with an optional answer label. */
export interface Edge {
  readonly from: string;
  readonly to: string;
  readonly label?: string;
}

/**
 * Works out the arrows of a process.
 * A decision links to each branch target, labelled with the answer.
 * A step links to the next node in the order written, unless it is listed on an end line.
 */
export function edges(process: Process): Edge[] {
  const ends = new Set(process.ends.map((end) => end.id));
  const result: Edge[] = [];

  process.nodes.forEach((node, index) => {
    if (isDecision(node)) {
      for (const branch of node.branches) {
        result.push({ from: node.id, to: branch.target, label: branch.answer });
      }
      return;
    }
    const next = process.nodes[index + 1];
    if (next !== undefined && !ends.has(node.id)) {
      result.push({ from: node.id, to: next.id });
    }
  });

  return result;
}
