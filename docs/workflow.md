# Multi-Agent Workflow

## How it works
When emails load, each thread is passed through the enrichment pipeline:

1. Gmail adapter fetches raw threads from Gmail REST API
2. Each thread is sent to /api/enrich
3. SummaryAgent and PriorityAgent run in parallel via Promise.all
4. Results are stored in React state alongside the email
5. UI updates in real time as each email is enriched

## Agents
- SummaryAgent: Summarizes thread into 3 bullet points
- PriorityAgent: Scores urgency as High, Medium, or Low
- DraftAgent: Generates reply suggestions on demand

## Skills
- add-email-adapter: Scaffold a new provider adapter
- write-agent-test: Generate unit tests for agents
- generate-spec: Write a spec from a feature description

## Hooks
- pre-commit: Run lint and tests before every commit
- post-generate: Run TypeScript check after code generation

## Plugins
- EmailPreviewPlugin: Live preview during email composition
- ProviderTestPlugin: Test OAuth flow for new providers