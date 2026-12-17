import {
  type FlowNode,
  isDecision,
  type Process,
  RACI_LETTERS,
  type SourcePosition,
} from "./ast.js";
import type { Diagnostic } from "./lexer.js";

/**
 * Checks that a parsed process makes sense as a whole: every reference points to something
 * that exists, ids are unique, roles are declared and each RACI entry has exactly one A.
 *
 * Run it only when `parse` reported no diagnostics. A line that failed to parse is missing
 * from the process, so references to it would be reported as unknown by mistake.
 */
export function validate(process: Process): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const report = (message: string, position: SourcePosition): void => {
    diagnostics.push({ message, position });
  };

  const nodes = new Map<string, FlowNode>();
  for (const node of process.nodes) {
    const first = nodes.get(node.id);
    if (first === undefined) {
      nodes.set(node.id, node);
    } else {
      report(
        `Duplicate id "${node.id}": it is already used on line ${first.position.line}`,
        node.position,
      );
    }
  }

  const roles = new Set(process.roles);
  const roleList = process.roles.join(", ");
  const checkRoles = process.roles.length > 0;
  if (!checkRoles && process.nodes.length > 0) {
    report("Missing roles: add a line like roles: Sales, Analyst", { line: 1, column: 1 });
  }

  const checkRole = (role: string, where: string, position: SourcePosition): void => {
    if (checkRoles && !roles.has(role)) {
      report(
        `Unknown role "${role}" ${where}. Add it to the roles line or use one of: ${roleList}`,
        position,
      );
    }
  };

  const checkNode = (id: string, where: string, position: SourcePosition): void => {
    if (!nodes.has(id)) {
      report(`Unknown step "${id}" ${where}`, position);
    }
  };

  for (const node of process.nodes) {
    if (isDecision(node)) {
      if (node.owner !== undefined) {
        checkRole(node.owner, `for decision "${node.id}"`, node.position);
      }
      if (node.branches.length < 2) {
        report(
          `Decision "${node.id}" needs at least two branches: add indented lines like "yes -> next"`,
          node.position,
        );
      }
      const answers = new Set<string>();
      for (const branch of node.branches) {
        if (answers.has(branch.answer)) {
          report(
            `Decision "${node.id}" lists the answer "${branch.answer}" twice`,
            branch.position,
          );
        }
        answers.add(branch.answer);
        checkNode(branch.target, `in a branch of decision "${node.id}"`, branch.position);
      }
    } else {
      checkRole(node.owner, `for step "${node.id}"`, node.position);
    }
  }

  for (const end of process.ends) {
    checkNode(end.id, "on the end line", end.position);
  }

  const raciNodes = new Set<string>();
  for (const entry of process.raci) {
    checkNode(entry.nodeId, "in a raci line", entry.position);
    if (raciNodes.has(entry.nodeId)) {
      report(`Step "${entry.nodeId}" has more than one raci line`, entry.position);
    }
    raciNodes.add(entry.nodeId);

    const accountable = entry.roles.A.length;
    if (accountable !== 1) {
      report(
        `The raci line for "${entry.nodeId}" needs exactly one A (accountable role), found ${accountable}`,
        entry.position,
      );
    }
    for (const letter of RACI_LETTERS) {
      for (const role of entry.roles[letter]) {
        checkRole(role, `in the raci line for "${entry.nodeId}"`, entry.position);
      }
    }
  }

  const requirementIds = new Set<string>();
  for (const requirement of process.requirements) {
    if (requirementIds.has(requirement.id)) {
      report(`Duplicate requirement id "${requirement.id}"`, requirement.position);
    }
    requirementIds.add(requirement.id);
    if (requirement.nodeId !== undefined) {
      checkNode(requirement.nodeId, `in requirement "${requirement.id}"`, requirement.position);
    }
  }

  return diagnostics.sort(
    (a, b) => a.position.line - b.position.line || a.position.column - b.position.column,
  );
}
