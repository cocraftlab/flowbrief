# Flowbrief

[![CI](https://github.com/cocraftlab/flowbrief/actions/workflows/ci.yml/badge.svg)](https://github.com/cocraftlab/flowbrief/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Turn plain-text process descriptions into flowcharts, RACI matrices and requirement checklists.

> **Status:** early development. The core library and the command-line tool work and are fully tested. The browser playground is in progress.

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

| Part                                                              | Status  |
| ----------------------------------------------------------------- | ------- |
| `.flow` lexer and parser, with line and column in every error     | Done    |
| Validation: unknown roles, missing steps, duplicate ids           | Done    |
| Generators: Mermaid flowchart, RACI table, requirements checklist | Done    |
| `flowbrief` command-line tool                                     | Done    |
| Browser playground with live preview                              | Planned |

## Command-line tool

Check a file for problems, with the line and column of each one:

```bash
npm run flowbrief -- check examples/onboarding.flow
```

Write a Markdown brief with the flowchart, RACI table and requirements checklist:

```bash
npm run flowbrief -- build examples/onboarding.flow --out brief.md
```

Use `--only flowchart`, `--only raci` or `--only requirements` to write just one part. `check` and `build` exit with code 1 when the file has problems, so they also work in CI.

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
| `packages/cli`  | The `flowbrief` command-line tool              |
| `apps/web`      | Browser playground with live preview (planned) |

## License

[MIT](LICENSE)
