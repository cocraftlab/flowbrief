import { type FlowNode, isDecision, type Process } from "../ast.js";
import { edges } from "../flow.js";

/** Escapes text for a double-quoted Mermaid label. */
function label(text: string): string {
  return `"${text.replaceAll('"', "#quot;")}"`;
}

/** Draws a node: a rectangle for a step, a rounded pill for an end step, a diamond for a decision. */
function shape(node: FlowNode, key: string, isEnd: boolean): string {
  if (isDecision(node)) {
    return `${key}{${label(node.question)}}`;
  }
  return isEnd ? `${key}([${label(node.label)}])` : `${key}[${label(node.label)}]`;
}

/**
 * Turns a process into Mermaid flowchart text, which GitHub, GitLab, Notion and the
 * Mermaid Live Editor can render. Expects a process that passed `validate`.
 *
 * Mermaid node keys are generated (n0, n1, ...) rather than taken from the .flow ids,
 * because some ids, such as "end", are reserved words in Mermaid.
 */
export function toMermaid(process: Process): string {
  const keys = new Map(process.nodes.map((node, index) => [node.id, `n${index}`]));
  const ends = new Set(process.ends.map((end) => end.id));
  const key = (id: string): string => keys.get(id) ?? id;

  const lines = ["---", `title: ${label(process.name)}`, "---", "flowchart TD"];
  for (const node of process.nodes) {
    lines.push(`  ${shape(node, key(node.id), ends.has(node.id))}`);
  }
  for (const edge of edges(process)) {
    const arrow = edge.label === undefined ? "-->" : `-->|${label(edge.label)}|`;
    lines.push(`  ${key(edge.from)} ${arrow} ${key(edge.to)}`);
  }

  return `${lines.join("\n")}\n`;
}
