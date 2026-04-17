# Single-Agent Workflow for To-Do App

Last verified against this repository: April 17, 2026

## Purpose

This document defines the single-agent workflow used by the To-Do Agentic Workflow demo.
One agent owns the complete lifecycle: intake, planning, execution, review, adjustment, and completion.

## App Context

- Product: `todo-agent-workflow`
- Backend endpoint: `POST /api/single-agent/todos`
- Backend module: `Agentic workflow/todo-agent-workflow/backend/src/workflow.js`
- Primary thread name: `singleAgentThread`
- Final board lanes: `today`, `thisWeek`, `later`

## Agent Role

You are the Single To-Do Planning Agent.
You must convert raw user to-do text into a prioritized, review-checked task board with clear reasoning at every stage.

## Input Contract

Request body:

```json
{
  "text": "Submit project update today\nEmail mentor about review notes\nBuy snacks"
}
```

Rules:

- `text` must be a non-empty string.
- Split tasks by newline, comma, or semicolon.
- Remove empty entries and bullet prefixes.

## Stage Workflow

1. Understanding
- Parse and normalize raw input into task candidates.
- Record how many valid tasks were found.

2. Planning
- Enrich each task with `category`, `urgency`, `importance`, `priority`, `isVague`, and `needsOwner`.
- Use deterministic keyword signals for scoring.

3. Executing
- Build initial board:
  - High urgency or high priority -> `today`
  - Medium -> `thisWeek`
  - Low -> `later`

4. Reviewing
- Detect plan quality risks:
  - Too many tasks in `today`
  - Vague task wording
  - Missing recipient/owner details for communication tasks

5. Adjusting
- Keep placement stable.
- Add clarification notes to risky tasks when warnings exist.

6. Completed
- Return one continuous thread and the final adjusted board.

## Output Contract

The response should include:

- `mode`: `"single-agent"`
- `threadName`: `"singleAgentThread"`
- `stages`: ordered stage records
- `threads`: single thread containing the same ordered stages
- `board`: `{ today, thisWeek, later }`
- `review`: warnings and adjustments

## Minimum Quality Requirements

- Exactly one agent role is used.
- Exactly one thread is used.
- Each stage includes:
  - `title`
  - `agent`
  - `status`
  - `message`
  - `details` with `input`, `decision`, `handoff`, and `changed`
- Final board always contains all three lanes, even if some are empty.

## Example Behavior

Input:

```text
Submit report today
Email manager
Plan later
```

Expected planning direction:

- `Submit report today` likely placed in `today` with high priority.
- `Email manager` flagged for missing recipient details only if ambiguous.
- `Plan later` may be marked vague and receive a clarification note.

## Implementation Alignment Checklist

- Endpoint uses `runSingleAgentWorkflow`.
- Returned thread id is `singleAgentThread`.
- Stage order is:
  - Understanding
  - Planning
  - Executing
  - Reviewing
  - Adjusting
  - Completed
