# Multi-Agent Workflow for To-Do App

Last verified against this repository: April 17, 2026

## Purpose

This document defines the multi-agent workflow used by the To-Do Agentic Workflow demo.
Specialist agents handle discrete responsibilities and pass structured handoffs to a coordinator.

## App Context

- Product: `todo-agent-workflow`
- Backend endpoint: `POST /api/multi-agent/todos`
- Backend module: `Agentic workflow/todo-agent-workflow/backend/src/workflow.js`
- Final coordinator thread: `coordinatorThread`
- Final board lanes: `today`, `thisWeek`, `later`

## Agent Roles

- Intake Agent: cleans raw to-do input into task candidates.
- Priority Agent: scores urgency/importance and assigns categories.
- Scheduling Agent: places tasks into board lanes.
- Review Agent: checks plan quality and identifies risks.
- Coordinator Agent: merges handoffs, applies adjustments, and publishes final result.

## Input Contract

Request body:

```json
{
  "text": "Submit project update today\nEmail mentor\nBuy snacks"
}
```

Rules:

- `text` must be non-empty.
- Split tasks by newline, comma, or semicolon.
- Remove empty rows and bullet markers.

## Stage Workflow

1. Understanding (Intake Agent)
- Normalize input and generate cleaned task list.

2. Planning (Priority Agent)
- Enrich tasks with `category`, `urgency`, `importance`, `priority`, `isVague`, `needsOwner`.

3. Executing (Scheduling Agent)
- Create initial board with `today`, `thisWeek`, `later`.

4. Reviewing (Review Agent)
- Flag overloaded lanes, vague tasks, and missing owner details.

5. Adjusting (Coordinator Agent)
- Apply risk annotations without breaking lane structure.

6. Completed (Coordinator Agent)
- Publish merged result across all threads.

## Output Contract

The response should include:

- `mode`: `"multi-agent"`
- `threadName`: `"coordinatorThread"`
- `stages`: combined stage records from all threads
- `threads`: named thread records for each specialist + coordinator
- `board`: `{ today, thisWeek, later }`
- `review`: warnings and adjustments

## Minimum Quality Requirements

- Each role has one clear responsibility.
- Each thread defines input, decision, output, and handoff.
- Only Coordinator Agent publishes final output.
- Stage order remains:
  - Understanding
  - Planning
  - Executing
  - Reviewing
  - Adjusting
  - Completed

## Example Behavior

Input:

```text
Submit report today
Email manager
Plan later
```

Expected planning direction:

- Intake Agent returns a clean 3-task list.
- Priority Agent scores and categorizes each task.
- Scheduling Agent likely places report in `today`.
- Review Agent may flag `Plan later` as vague.
- Coordinator Agent adds note annotations and returns final board.

