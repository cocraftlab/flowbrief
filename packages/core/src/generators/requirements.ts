import { findNode, isDecision, type Process } from "../ast.js";
import { escapeMarkdown } from "./markdown.js";

/**
 * Turns the requirements of a process into a Markdown task list, in the order written.
 * Each item shows the id, the text, the priority and, when given, the step it belongs to.
 * Returns an empty string when the process has no requirements.
 * Expects a process that passed `validate`.
 */
export function toRequirementsChecklist(process: Process): string {
  const lines = process.requirements.map((requirement) => {
    const details: string[] = [requirement.priority];
    if (requirement.nodeId !== undefined) {
      const node = findNode(process, requirement.nodeId);
      const name =
        node === undefined ? requirement.nodeId : isDecision(node) ? node.question : node.label;
      details.push(`step: ${escapeMarkdown(name)}`);
    }
    return `- [ ] **${escapeMarkdown(requirement.id)}** ${escapeMarkdown(requirement.text)} (${details.join(", ")})`;
  });

  return lines.length === 0 ? "" : `${lines.join("\n")}\n`;
}
