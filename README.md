# Flowbrief

[![CI](https://github.com/cocraftlab/flowbrief/actions/workflows/ci.yml/badge.svg)](https://github.com/cocraftlab/flowbrief/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Turn plain-text process descriptions into flowcharts, RACI matrices and requirement checklists.

> **Status:** early development. The `.flow` parser works and is fully tested. Validation, output generators, the CLI and the browser playground are in progress.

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

## Roadmap

| Part                                                              | Status      |
| ----------------------------------------------------------------- | ----------- |
| `.flow` lexer and parser, with line and column in every error     | Done        |
| Validation: unknown roles, missing steps, duplicate ids           | In progress |
| Generators: Mermaid flowchart, RACI table, requirements checklist | Planned     |
| `flowbrief` command-line tool                                     | Planned     |
| Browser playground with live preview                              | Planned     |

## Development

Requires Node.js 26 or later.

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

## Packages

| Package         | What it is                                     |
| --------------- | ---------------------------------------------- |
| `packages/core` | Parser and generators, no runtime dependencies |
| `packages/cli`  | The `flowbrief` command-line tool (planned)    |
| `apps/web`      | Browser playground with live preview (planned) |

## License

[MIT](LICENSE)
