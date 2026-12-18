import type { Process } from "../ast.js";
import { escapeMarkdown } from "./markdown.js";
import { toMermaid } from "./mermaid.js";
import { toRaciTable } from "./raci.js";
import { toRequirementsChecklist } from "./requirements.js";

/**
 * Combines all three outputs into one Markdown document: the flowchart in a mermaid code
 * block, then the RACI table and the requirements checklist. Sections with nothing to show
 * are left out. Expects a process that passed `validate`.
 */
export function toBrief(process: Process): string {
  const sections = [
    `# ${escapeMarkdown(process.name)}`,
    `## Flowchart\n\n\`\`\`mermaid\n${toMermaid(process)}\`\`\``,
  ];
  const raci = toRaciTable(process);
  if (raci !== "") {
    sections.push(`## RACI\n\n${raci.trimEnd()}`);
  }
  const requirements = toRequirementsChecklist(process);
  if (requirements !== "") {
    sections.push(`## Requirements\n\n${requirements.trimEnd()}`);
  }
  return `${sections.join("\n\n")}\n`;
}
