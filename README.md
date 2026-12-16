# Flowbrief

Turn plain-text process descriptions into flowcharts, RACI matrices and requirement checklists.

> **Status:** early development. Not ready for use yet.

## What it does

Write a business process once as a short text file:

```text
process "Client onboarding"
roles: Sales, Analyst, Client

step inquiry "Receive inquiry" by Sales
step scope "Define scope" by Analyst
decide fit "Good fit?" by Analyst
  yes -> proposal
  no -> decline
step proposal "Send proposal" by Sales
step decline "Send polite decline" by Sales
end proposal, decline

raci scope: R=Analyst A=Analyst C=Client
req REQ-1 must "Proposal states a fixed number of revisions" for proposal
```

Flowbrief turns it into:

- a **flowchart** (Mermaid)
- a **RACI matrix** (Markdown table)
- a **requirements checklist** (Markdown task list)

## Packages

| Package         | What it is                                     |
| --------------- | ---------------------------------------------- |
| `packages/core` | Parser and generators, no runtime dependencies |
| `packages/cli`  | The `flowbrief` command-line tool              |
| `apps/web`      | Browser playground with live preview           |

## License

[MIT](LICENSE)
