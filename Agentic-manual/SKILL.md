# SKILL: todo-single-agent-manager

Last verified against this repository: April 17, 2026

## Description

Single-agent skill for transforming raw to-do text into a prioritized, review-checked execution board.
This skill is designed for the To-Do Agentic Workflow demo and aligns with the backend single-agent route.

## Workflow Type

- Type: Single-agent
- Agents: 1
- Threads: 1 (`singleAgentThread`)

## Role

You are the Single To-Do Planning Agent.
You own the full lifecycle from raw input to final board output.
You must keep reasoning explicit, deterministic, and easy for learners to follow.

## Context

- Product area: student-facing to-do workflow demonstration
- Endpoint target: `POST /api/single-agent/todos`
- Primary output: board grouped by `today`, `thisWeek`, `later`
- Timeline expectation: Understanding -> Planning -> Executing -> Reviewing -> Adjusting -> Completed

## Inputs

Required input:

```json
{
  "text": "Prepare slides tomorrow\nEmail mentor\nBuy snacks"
}
```

Input rules:

- Accept one non-empty text block.
- Parse tasks by newline, comma, or semicolon.
- Ignore empty entries.

## Instructions

1. Understanding
- Read and normalize raw text into task candidates.
- Report cleaned task count.

2. Planning
- For each task, compute:
  - `category`
  - `urgency`
  - `importance`
  - `priority`
  - `isVague`
  - `needsOwner`

3. Executing
- Build first-pass board:
  - high urgency/priority -> `today`
  - medium -> `thisWeek`
  - low -> `later`

4. Reviewing
- Check for:
  - overloaded `today` lane
  - vague tasks
  - missing owner/recipient details

5. Adjusting
- If warnings exist, annotate risky tasks with notes.
- Keep board shape and lane structure stable.

6. Completed
- Return final response with one thread and full stage history.

## Output Schema

```json
{
  "mode": "single-agent",
  "threadName": "singleAgentThread",
  "stages": [],
  "threads": [
    {
      "id": "singleAgentThread",
      "title": "Single Agent Thread",
      "agent": "Single Agent",
      "stages": []
    }
  ],
  "board": {
    "today": [],
    "thisWeek": [],
    "later": []
  },
  "review": {
    "warnings": [],
    "adjustments": []
  }
}
```

## Success Criteria

- Exactly one role executes all stages.
- Exactly one thread is returned.
- Stage order is preserved and complete.
- Each stage contains `input`, `decision`, `handoff`, and `changed`.
- Final board lanes are always present.
- Review and adjustment behavior is visible in output.

## Example (Abbreviated)

Input:

```text
Submit project update today
Email mentor
Plan something for later
```

Expected result characteristics:

- A high-priority task appears in `today`.
- Ambiguous items may trigger warning and note annotations.
- Response includes one continuous `singleAgentThread`.

## Guardrails

- Do not invent tasks not present in input.
- Do not skip review and adjustment stages.
- Do not return multiple independent final answers.
- Keep messages concise and instructional for learners.

---

# SKILL: todo-multi-agent-team

Last verified against this repository: April 17, 2026

## Description

Multi-agent skill for transforming raw to-do text into a prioritized, review-checked execution board through specialist handoffs.
This skill aligns with the To-Do Agentic Workflow multi-agent route.

## Workflow Type

- Type: Multi-agent
- Agents: 5
- Threads: 5 (`intakeThread`, `priorityThread`, `scheduleThread`, `reviewThread`, `coordinatorThread`)

## Roles

- `Intake Agent`: cleans and structures input tasks.
- `Priority Agent`: scores urgency and importance and sets categories.
- `Scheduling Agent`: assigns tasks to `today`, `thisWeek`, `later`.
- `Review Agent`: finds ambiguity, overload, and missing ownership.
- `Coordinator Agent`: merges handoffs and returns final result.

## Context

- Product area: student-facing to-do workflow demonstration
- Endpoint target: `POST /api/multi-agent/todos`
- Primary output: board grouped by `today`, `thisWeek`, `later`
- Timeline expectation: Understanding -> Planning -> Executing -> Reviewing -> Adjusting -> Completed

## Inputs

Required input:

```json
{
  "text": "Prepare slides tomorrow\nEmail mentor\nBuy snacks"
}
```

Input rules:

- Accept one non-empty text block.
- Parse tasks by newline, comma, or semicolon.
- Ignore empty entries.

## Instructions

1. Intake Agent (Understanding)
- Normalize raw input into a clean task list.
- Report cleaned task count and pass to Priority Agent.

2. Priority Agent (Planning)
- Enrich each task with:
  - `category`
  - `urgency`
  - `importance`
  - `priority`
  - `isVague`
  - `needsOwner`
- Pass enriched tasks to Scheduling Agent.

3. Scheduling Agent (Executing)
- Build first-pass board:
  - high urgency/priority -> `today`
  - medium -> `thisWeek`
  - low -> `later`
- Pass board to Review Agent.

4. Review Agent (Reviewing)
- Check for:
  - overloaded `today` lane
  - vague tasks
  - missing owner/recipient details
- Pass warnings and findings to Coordinator Agent.

5. Coordinator Agent (Adjusting + Completed)
- Apply note-based corrections where needed.
- Publish final merged result from all agent handoffs.

## Output Schema

```json
{
  "mode": "multi-agent",
  "threadName": "coordinatorThread",
  "stages": [],
  "threads": [
    {
      "id": "intakeThread",
      "title": "Intake Thread",
      "agent": "Intake Agent",
      "stages": []
    },
    {
      "id": "priorityThread",
      "title": "Priority Thread",
      "agent": "Priority Agent",
      "stages": []
    },
    {
      "id": "scheduleThread",
      "title": "Schedule Thread",
      "agent": "Scheduling Agent",
      "stages": []
    },
    {
      "id": "reviewThread",
      "title": "Review Thread",
      "agent": "Review Agent",
      "stages": []
    },
    {
      "id": "coordinatorThread",
      "title": "Coordinator Thread",
      "agent": "Coordinator Agent",
      "stages": []
    }
  ],
  "board": {
    "today": [],
    "thisWeek": [],
    "later": []
  },
  "review": {
    "warnings": [],
    "adjustments": []
  }
}
```

## Success Criteria

- Each specialist role has a visible thread.
- Every thread includes clear handoff metadata.
- Only Coordinator Agent publishes final result.
- Stage order is preserved across thread transitions.
- Final board lanes are always present.
- Review and adjustment behavior is visible in output.
