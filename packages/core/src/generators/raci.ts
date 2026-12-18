import { type FlowNode, isDecision, type Process, RACI_LETTERS } from "../ast.js";
import { escapeMarkdown } from "./markdown.js";

/** The text shown for a node: a step's label or a decision's question. */
function title(node: FlowNode): string {
  return isDecision(node) ? node.question : node.label;
}

/**
 * Turns the raci lines of a process into a Markdown table: one row per step, one column per
 * role, and letters such as "R, A" in each cell. Rows follow the order of the steps, not the
 * order of the raci lines. Returns an empty string when the process has no raci lines.
 * Expects a process that passed `validate`.
 */
export function toRaciTable(process: Process): string {
  const entries = new Map(process.raci.map((entry) => [entry.nodeId, entry]));
  const rows: string[][] = [];

  for (const node of process.nodes) {
    const entry = entries.get(node.id);
    if (entry === undefined) {
      continue;
    }
    const cells = process.roles.map((role) =>
      RACI_LETTERS.filter((letter) => entry.roles[letter].includes(role)).join(", "),
    );
    rows.push([escapeMarkdown(title(node)), ...cells]);
  }

  if (rows.length === 0) {
    return "";
  }

  const header = ["Step", ...process.roles.map(escapeMarkdown)];
  const lines = [header, header.map(() => "---"), ...rows].map(
    (cells) => `| ${cells.join(" | ")} |`,
  );
  return `${lines.join("\n")}\n`;
}
