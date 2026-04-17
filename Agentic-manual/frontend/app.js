const SAMPLE_TODOS = `Submit project update today
Email mentor about review notes
Prepare slides for Friday demo
Buy snacks for study group
Read agentic workflow chapter
Plan something for later`;

const CATEGORY_KEYWORDS = [
  { category: "learning", words: ["study", "learn", "read", "practice", "course", "chapter"] },
  { category: "communication", words: ["email", "call", "message", "reply", "meet"] },
  { category: "delivery", words: ["submit", "send", "publish", "deploy", "share"] },
  { category: "home", words: ["buy", "clean", "cook", "laundry", "snacks"] },
  { category: "planning", words: ["plan", "schedule", "prepare", "outline", "slides"] }
];

const URGENT_WORDS = ["today", "urgent", "asap", "now", "tonight", "deadline"];
const SOON_WORDS = ["tomorrow", "soon", "week", "friday", "monday", "next"];
const VAGUE_WORDS = ["stuff", "things", "misc", "something", "later"];

const MODES = {
  single: {
    label: "Single Agent",
    skillName: "todo-single-agent-manager",
    primaryThread: "singleAgentThread",
    runButtonText: "Run Single-Agent Workflow"
  },
  multi: {
    label: "Multi Agent",
    skillName: "todo-multi-agent-team",
    primaryThread: "coordinatorThread",
    runButtonText: "Run Multi-Agent Workflow"
  }
};

let currentMode = "single";

const todoForm = document.getElementById("todo-form");
const todoText = document.getElementById("todo-text");
const sampleBtn = document.getElementById("sample-btn");
const errorEl = document.getElementById("error");
const threadsEl = document.getElementById("threads");
const threadCountEl = document.getElementById("thread-count");
const jsonOutputEl = document.getElementById("json-output");
const copyJsonBtn = document.getElementById("copy-json-btn");
const runBtn = document.getElementById("run-btn");
const skillNameEl = document.getElementById("skill-name");
const primaryThreadEl = document.getElementById("primary-thread");

const singleModeBtn = document.getElementById("mode-single");
const multiModeBtn = document.getElementById("mode-multi");

const laneEls = {
  today: document.getElementById("lane-today"),
  thisWeek: document.getElementById("lane-thisWeek"),
  later: document.getElementById("lane-later")
};

todoText.value = SAMPLE_TODOS;
setMode("single");
renderEmptyState();

singleModeBtn.addEventListener("click", () => {
  setMode("single");
  renderEmptyState();
});

multiModeBtn.addEventListener("click", () => {
  setMode("multi");
  renderEmptyState();
});

sampleBtn.addEventListener("click", () => {
  todoText.value = SAMPLE_TODOS;
  errorEl.textContent = "";
});

copyJsonBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(jsonOutputEl.textContent);
    copyJsonBtn.textContent = "Copied";
    window.setTimeout(() => {
      copyJsonBtn.textContent = "Copy JSON";
    }, 900);
  } catch (_error) {
    copyJsonBtn.textContent = "Copy failed";
    window.setTimeout(() => {
      copyJsonBtn.textContent = "Copy JSON";
    }, 900);
  }
});

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = todoText.value || "";
  if (!text.trim()) {
    errorEl.textContent = "Add a to-do list before running the workflow.";
    renderEmptyState();
    return;
  }

  errorEl.textContent = "";
  const result = currentMode === "multi" ? runMultiAgentWorkflow(text) : runSingleAgentWorkflow(text);
  renderResult(result);
});

function setMode(mode) {
  currentMode = mode;
  const config = MODES[mode];

  singleModeBtn.classList.toggle("active", mode === "single");
  multiModeBtn.classList.toggle("active", mode === "multi");

  skillNameEl.textContent = config.skillName;
  primaryThreadEl.textContent = config.primaryThread;
  runBtn.textContent = config.runButtonText;
}

function runSingleAgentWorkflow(rawText) {
  const parsed = parseTodos(rawText);
  const enriched = enrichTodos(parsed);
  const board = buildBoard(enriched);
  const review = reviewPlan(enriched, board);
  const adjustedBoard = adjustBoard(board, review);

  const stages = [
    makeStage("Understanding", "Single Agent", "Read raw to-do text and normalized task candidates.", {
      input: rawText.trim(),
      decision: `Parsed ${parsed.length} valid tasks after cleanup.`,
      handoff: "Planning input",
      changed: "Removed empty rows and normalized separators."
    }),
    makeStage("Planning", "Single Agent", "Scored urgency, importance, and category for each task.", {
      input: `${parsed.length} cleaned tasks`,
      decision: "Applied deterministic keyword scoring rules.",
      handoff: "Send enriched tasks to Executing.",
      changed: enriched.map((task) => `${task.title} -> P${task.priority}`)
    }),
    makeStage("Executing", "Single Agent", "Built a first-pass board for today, thisWeek, and later.", {
      input: "Enriched tasks",
      decision: "High urgency/priority to today, medium to thisWeek, low to later.",
      handoff: "Send board to Reviewing.",
      changed: summarizeBoard(board)
    }),
    makeStage(
      "Reviewing",
      "Single Agent",
      "Checked overload, ambiguity, and missing owner details.",
      {
        input: "Draft board and enriched tasks",
        decision: review.warnings.length ? "Warnings detected." : "No warnings detected.",
        handoff: "Send findings to Adjusting.",
        changed: review.warnings
      },
      review.warnings.length ? "warning" : "done"
    ),
    makeStage(
      "Adjusting",
      "Single Agent",
      "Applied clarification notes while keeping board structure stable.",
      {
        input: "Review findings",
        decision: review.warnings.length ? "Added note-based corrections." : "No adjustments needed.",
        handoff: "Send adjusted board to Completed.",
        changed: review.adjustments
      },
      review.warnings.length ? "done" : "skipped"
    ),
    makeStage("Completed", "Single Agent", "Published final single-thread response payload.", {
      input: "Adjusted board and stage log",
      decision: "Return output contract under singleAgentThread.",
      handoff: "singleAgentThread",
      changed: summarizeBoard(adjustedBoard)
    })
  ];

  return {
    mode: "single-agent",
    threadName: "singleAgentThread",
    stages,
    threads: [
      {
        id: "singleAgentThread",
        title: "Single Agent Thread",
        agent: "Single Agent",
        stages
      }
    ],
    board: adjustedBoard,
    review
  };
}

function runMultiAgentWorkflow(rawText) {
  const parsed = parseTodos(rawText);
  const enriched = enrichTodos(parsed);
  const board = buildBoard(enriched);
  const review = reviewPlan(enriched, board);
  const adjustedBoard = adjustBoard(board, review);

  const threads = [
    makeThread("intakeThread", "Intake Thread", "Intake Agent", [
      makeStage("Understanding", "Intake Agent", "Cleaned raw input into explicit tasks.", {
        input: rawText.trim(),
        decision: `Accepted ${parsed.length} non-empty tasks.`,
        handoff: "Cleaned list for Priority Agent.",
        changed: parsed.map((task) => task.title)
      })
    ]),
    makeThread("priorityThread", "Priority Thread", "Priority Agent", [
      makeStage("Planning", "Priority Agent", "Assigned urgency, importance, and category signals.", {
        input: "Cleaned tasks from Intake Agent",
        decision: "Used keywords and delivery verbs to score priority.",
        handoff: "Scored tasks for Scheduling Agent.",
        changed: enriched.map((task) => `${task.title}: P${task.priority} (${task.category})`)
      })
    ]),
    makeThread("scheduleThread", "Schedule Thread", "Scheduling Agent", [
      makeStage("Executing", "Scheduling Agent", "Placed tasks in today, thisWeek, and later lanes.", {
        input: "Scored tasks",
        decision: "Prioritize urgency first, then importance.",
        handoff: "Draft board for Review Agent.",
        changed: summarizeBoard(board)
      })
    ]),
    makeThread("reviewThread", "Review Thread", "Review Agent", [
      makeStage(
        "Reviewing",
        "Review Agent",
        "Checked vague tasks, overloaded lanes, and missing owner data.",
        {
          input: "Draft board and enriched tasks",
          decision: review.warnings.length ? "Send warnings to Coordinator Agent." : "Approve board.",
          handoff: "Review findings for Coordinator Agent.",
          changed: review.warnings
        },
        review.warnings.length ? "warning" : "done"
      )
    ]),
    makeThread("coordinatorThread", "Coordinator Thread", "Coordinator Agent", [
      makeStage(
        "Adjusting",
        "Coordinator Agent",
        "Merged handoffs and added note-based corrections where needed.",
        {
          input: "All specialist handoffs",
          decision: review.warnings.length ? "Annotate risky tasks." : "No adjustment required.",
          handoff: "Final board for publication.",
          changed: review.adjustments
        },
        review.warnings.length ? "done" : "skipped"
      ),
      makeStage("Completed", "Coordinator Agent", "Published final multi-agent output contract.", {
        input: "Adjusted board and thread handoffs",
        decision: "Return coordinated result with specialist threads.",
        handoff: "coordinatorThread",
        changed: summarizeBoard(adjustedBoard)
      })
    ])
  ];

  return {
    mode: "multi-agent",
    threadName: "coordinatorThread",
    stages: threads.flatMap((thread) => thread.stages),
    threads,
    board: adjustedBoard,
    review
  };
}

function parseTodos(rawText) {
  return rawText
    .split(/\r?\n|;|,/)
    .map((line) => line.trim().replace(/^[-*]\s*/, ""))
    .filter(Boolean)
    .map((title, index) => ({
      id: `task-${index + 1}`,
      title
    }));
}

function enrichTodos(tasks) {
  return tasks.map((task) => {
    const lowerTitle = task.title.toLowerCase();
    const urgency = getSignalScore(lowerTitle, URGENT_WORDS, 3) + getSignalScore(lowerTitle, SOON_WORDS, 1);
    const importance = /submit|send|deliver|deadline|exam|project|client|manager/.test(lowerTitle) ? 3 : 1;
    const priority = Math.max(1, Math.min(5, urgency + importance));
    const category = getCategory(lowerTitle);
    const isVague = VAGUE_WORDS.some((word) => lowerTitle.includes(word)) || task.title.length < 8;
    const needsOwner = /call|email|meet|message|send/.test(lowerTitle) && !/to |with |for /.test(lowerTitle);

    return {
      ...task,
      category,
      urgency,
      importance,
      priority,
      isVague,
      needsOwner,
      notes: []
    };
  });
}

function getSignalScore(value, words, score) {
  return words.some((word) => value.includes(word)) ? score : 0;
}

function getCategory(value) {
  const match = CATEGORY_KEYWORDS.find((entry) => entry.words.some((word) => value.includes(word)));
  return match ? match.category : "general";
}

function buildBoard(tasks) {
  return tasks.reduce(
    (board, task) => {
      if (task.priority >= 4 || task.urgency >= 3) {
        board.today.push(task);
      } else if (task.priority >= 2 || task.urgency > 0) {
        board.thisWeek.push(task);
      } else {
        board.later.push(task);
      }

      return board;
    },
    { today: [], thisWeek: [], later: [] }
  );
}

function reviewPlan(tasks, board) {
  const warnings = [];
  const vagueTasks = tasks.filter((task) => task.isVague);
  const missingOwnerTasks = tasks.filter((task) => task.needsOwner);

  if (board.today.length > 4) {
    warnings.push("Today has more than four tasks; consider moving lower-priority work.");
  }

  if (vagueTasks.length) {
    warnings.push(`Clarify vague tasks: ${vagueTasks.map((task) => task.title).join(", ")}.`);
  }

  if (missingOwnerTasks.length) {
    warnings.push(
      `Add recipient/owner details for: ${missingOwnerTasks.map((task) => task.title).join(", ")}.`
    );
  }

  return {
    warnings,
    adjustments: warnings.length
      ? ["Added clarification notes to tasks flagged during review."]
      : ["No adjustments needed."]
  };
}

function adjustBoard(board, review) {
  if (!review.warnings.length) {
    return board;
  }

  return {
    today: board.today.map(addNotes),
    thisWeek: board.thisWeek.map(addNotes),
    later: board.later.map(addNotes)
  };
}

function addNotes(task) {
  return {
    ...task,
    notes: [
      ...task.notes,
      ...(task.isVague ? ["Clarify the exact action."] : []),
      ...(task.needsOwner ? ["Add recipient or owner."] : [])
    ]
  };
}

function makeThread(id, title, agent, stages) {
  return { id, title, agent, stages };
}

function makeStage(title, agent, message, details, status = "done") {
  return {
    id: `${agent}-${title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    agent,
    status,
    message,
    details
  };
}

function summarizeBoard(board) {
  return {
    today: board.today.length,
    thisWeek: board.thisWeek.length,
    later: board.later.length
  };
}

function renderEmptyState() {
  const placeholderThreads = currentMode === "multi"
    ? [
        { id: "intakeThread", title: "Intake Thread", agent: "Intake Agent", stages: [] },
        { id: "priorityThread", title: "Priority Thread", agent: "Priority Agent", stages: [] },
        { id: "scheduleThread", title: "Schedule Thread", agent: "Scheduling Agent", stages: [] },
        { id: "reviewThread", title: "Review Thread", agent: "Review Agent", stages: [] },
        { id: "coordinatorThread", title: "Coordinator Thread", agent: "Coordinator Agent", stages: [] }
      ]
    : [{ id: "singleAgentThread", title: "Single Agent Thread", agent: "Single Agent", stages: [] }];

  renderThreads(placeholderThreads, true);
  renderLane("today", []);
  renderLane("thisWeek", []);
  renderLane("later", []);
  jsonOutputEl.textContent = "{}";
}

function renderResult(result) {
  renderThreads(result.threads, false);
  renderLane("today", result.board.today);
  renderLane("thisWeek", result.board.thisWeek);
  renderLane("later", result.board.later);
  jsonOutputEl.textContent = JSON.stringify(result, null, 2);
}

function renderThreads(threads, isEmptyState) {
  threadCountEl.textContent = `${threads.length} threads`;

  threadsEl.innerHTML = threads
    .map(
      (thread) => `
      <article class="thread">
        <div class="thread-head">
          <h3>${escapeHtml(thread.title)}</h3>
          <span class="thread-agent">${escapeHtml(thread.agent)}</span>
        </div>
        ${
          thread.stages.length
            ? `<div class="stages">${thread.stages.map((stage) => renderStage(stage)).join("")}</div>`
            : `<p class="empty">${
                isEmptyState ? "Run the workflow to populate this thread." : "No stages recorded."
              }</p>`
        }
      </article>
    `
    )
    .join("");
}

function renderStage(stage) {
  return `
    <article class="stage">
      <div class="stage-top">
        <span class="status ${escapeHtml(stage.status)}">${escapeHtml(stage.status)}</span>
        <h3>${escapeHtml(stage.title)}</h3>
      </div>
      <p>${escapeHtml(stage.message)}</p>
      <dl>
        <div>
          <dt>Input</dt>
          <dd>${formatValue(stage.details.input)}</dd>
        </div>
        <div>
          <dt>Decision</dt>
          <dd>${formatValue(stage.details.decision)}</dd>
        </div>
        <div>
          <dt>Handoff</dt>
          <dd>${formatValue(stage.details.handoff)}</dd>
        </div>
        <div>
          <dt>Changed</dt>
          <dd>${formatValue(stage.details.changed)}</dd>
        </div>
      </dl>
    </article>
  `;
}

function renderLane(key, tasks) {
  const lane = laneEls[key];
  if (!tasks.length) {
    lane.innerHTML = '<li class="empty">No tasks in this lane.</li>';
    return;
  }

  lane.innerHTML = tasks
    .map(
      (task) => `
      <li>
        <span class="task-title">${escapeHtml(task.title)}</span>
        <span class="task-meta">${escapeHtml(task.category)} | Priority P${escapeHtml(String(task.priority))}</span>
        ${
          task.notes.length
            ? `<span class="task-note">${escapeHtml(task.notes.join(" "))}</span>`
            : ""
        }
      </li>
    `
    )
    .join("");
}

function formatValue(value) {
  if (Array.isArray(value)) {
    if (!value.length) {
      return "None";
    }

    return escapeHtml(value.join(", "));
  }

  if (value && typeof value === "object") {
    const flattened = Object.entries(value)
      .map(([key, item]) => `${key}: ${item}`)
      .join(", ");
    return escapeHtml(flattened || "None");
  }

  return escapeHtml(String(value || "None"));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
