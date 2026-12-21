console.log("VolleyLife board is running!");
const SUPABASE_URL = "https://cninigteztvohsabpfbw.supabase.co";
const SUPABASE_KEY = "sb_publishable_XeuFS2oRuL_Can-2iB_Pzw_ykIG5CpX";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const statusMessage = document.querySelector("#status-message");

function showMessage(text, type) {
  statusMessage.textContent = text;
  statusMessage.className = "status-message " + type;
}

function clearMessage() {
  statusMessage.textContent = "";
  statusMessage.className = "status-message";
}

async function startGuestSession() {
  const { data } = await db.auth.getSession();

  if (data.session) {
    console.log("Welcome back, guest:", data.session.user.id);
    return;
  }

  const result = await db.auth.signInAnonymously();

  if (result.error) {
    console.error("Guest sign-in failed:", result.error.message);
    return;
  }

  console.log("New guest:", result.data.user.id);
}
async function loadTasks() {
  showMessage("Loading tasks...", "info");

  const { data, error } = await db
    .from("tasks")
    .select("*")
    .order("created_at");

  if (error) {
    console.error("Could not load tasks:", error.message);
    showMessage("Couldn't load your tasks. Check your connection and refresh.", "error");
    return;
  }

  clearMessage();
  renderTasks(data);
    updateRecord(data);
      renderHistory(data);
}
const emptyMessages = {
  todo: "Time to do some practice! Drag a task here to get started.",
  in_progress: "Play in progress! Drag a task here to continue working on it.",
  in_review: "Coach is evaluating! Drag a task here for review.",
  done: "Lets get a win! Drag a task here to mark it as complete.",
};
const columns = [
  { status: "todo", label: "To Do" },
  { status: "in_progress", label: "In Progress" },
  { status: "in_review", label: "In Review" },
  { status: "done", label: "Done" },
];
const teamsById = {};

async function loadTeams() {
  const { data, error } = await db.from("teams").select("*").order("name");

  if (error) {
    console.error("Could not load teams:", error.message);
    showMessage("Couldn't load opponents. Try refreshing.", "error");
    return;
  }

  const select = document.querySelector("#game-opponent");
  for (const team of data) {
    teamsById[team.id] = team;

    const option = document.createElement("option");
    option.value = team.id;
    option.textContent = team.name;
    select.append(option);
  }
}
function createVsBanner(team) {
  const banner = document.createElement("div");
  banner.className = "vs-banner";
  banner.style.setProperty("--opp-1", team.color_1);
  banner.style.setProperty("--opp-2", team.color_2);

  const home = document.createElement("span");
  home.className = "team-badge home";
  home.textContent = "NP";

  const vs = document.createElement("span");
  vs.className = "vs";
  vs.textContent = "VS";

  const away = document.createElement("span");
  away.className = "team-badge away";
  away.textContent = team.short_name;

  banner.append(home, vs, away);
  return banner;
}
function createScoreForm(task) {
  const form = document.createElement("form");
  form.className = "score-form";

  const npInput = document.createElement("input");
  npInput.type = "number";
  npInput.min = 0;
  npInput.max = 3;
  npInput.required = true;
  npInput.placeholder = "NP";
  npInput.setAttribute("aria-label", "New Paltz sets won");

  const dash = document.createElement("span");
  dash.textContent = "–";

  const oppInput = document.createElement("input");
  oppInput.type = "number";
  oppInput.min = 0;
  oppInput.max = 3;
  oppInput.required = true;
  oppInput.placeholder = "OPP";
  oppInput.setAttribute("aria-label", "Opponent sets won");

  const saveBtn = document.createElement("button");
  saveBtn.type = "submit";
  saveBtn.textContent = "Save score";

  form.append(npInput, dash, oppInput, saveBtn);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveScore(task.id, Number(npInput.value), Number(oppInput.value));
  });

  return form;
}
function updateRecord(tasks) {
  let wins = 0;
  let losses = 0;

  for (const task of tasks) {
    if (
      task.task_type === "match" &&
      task.status === "done" &&
      task.np_sets !== null &&
      task.opp_sets !== null &&
      !task.archived
    ) {
      if (task.np_sets > task.opp_sets) {
        wins++;
      } else {
        losses++;
      }
    }
  }

  const total = wins + losses;
  document.querySelector("#record-value").textContent = wins + "–" + losses;

  if (total === 0) {
    document.querySelector("#record-detail").textContent = "No games played yet";
  } else {
    const winRate = Math.round((wins / total) * 100);
    document.querySelector("#record-detail").textContent =
      winRate + "% win rate · " + total + " games";
  }
}
function formatTimestamp(timestamp) {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function renderHistory(tasks) {
      tasks = tasks.filter((task) => !task.archived);
  const list = document.querySelector("#history-list");
  list.innerHTML = "";

  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "Your season log is empty. Add a task or game to get started.";
    list.append(empty);
    return;
  }

  const newestFirst = [...tasks].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );

  for (const task of newestFirst) {
    const item = document.createElement("li");
    item.className = "history-item";

    const info = document.createElement("div");

    const title = document.createElement("div");
    title.className = "history-title";
    title.textContent = task.title;

    const details = [];
    details.push(task.task_type === "match" ? "Game" : "Task");
    if (task.np_sets !== null && task.opp_sets !== null) {
      details.push((task.np_sets > task.opp_sets ? "W " : "L ") + task.np_sets + "–" + task.opp_sets);
    }
    details.push("Added " + formatTimestamp(task.created_at));
    if (task.completed_at) details.push("Completed " + formatTimestamp(task.completed_at));
    if (task.deleted_at) details.push("Deleted " + formatTimestamp(task.deleted_at));

    const meta = document.createElement("div");
    meta.className = "history-meta";
    meta.textContent = details.join(" · ");

    info.append(title, meta);

    const pills = document.createElement("div");
    pills.className = "history-pills";


    if (task.status === "done") {
      const completedPill = document.createElement("span");
      completedPill.className = "badge pill-completed";
      completedPill.textContent = "Completed";
      pills.append(completedPill);
    } else {
      const notCompletedPill = document.createElement("span");
      notCompletedPill.className = "badge pill-open";
      notCompletedPill.textContent = "Not completed";
      pills.append(notCompletedPill);
    }

    if (task.deleted_at) {
      const deletedPill = document.createElement("span");
      deletedPill.className = "badge pill-deleted";
      deletedPill.textContent = "Deleted";
      pills.append(deletedPill);
    }

    item.append(info, pills);
    list.append(item);
  }
}
const priorityRank = {
  high: 1,
  normal: 2,
  low: 3
};
function compareTasks(a, b) {
  // 1. Tasks with a due date come before tasks without one
  if (a.due_date && !b.due_date) return -1;
  if (!a.due_date && b.due_date) return 1;

  // 2. Earlier due dates first
  if (a.due_date && b.due_date && a.due_date !== b.due_date) {
    return a.due_date < b.due_date ? -1 : 1;
  }

  // 3. Same date (or both empty): higher priority first
  return priorityRank[a.priority] - priorityRank[b.priority];
}
function renderTasks(tasks) {
  // Empty every column first, so cards don't get added twice
  document.querySelectorAll(".card-list").forEach((list) => {
    list.innerHTML = "";
  });

    for (const task of [...tasks].sort(compareTasks)) { 
        if (task.deleted_at) continue;
    const card = document.createElement("div");
    card.className = "card";
        const titleEl = document.createElement("div");
    titleEl.className = "card-title";
    titleEl.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const priorityBadge = document.createElement("span");
    priorityBadge.className = "badge priority-" + task.priority;
    priorityBadge.textContent = task.priority;
    meta.append(priorityBadge);

    if (task.due_date) {
      const dueBadge = document.createElement("span");
      dueBadge.className = "badge due";
      dueBadge.textContent = "Due " + formatDate(task.due_date);
      meta.append(dueBadge);
    }

        const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "×";
    deleteBtn.setAttribute("aria-label", "Delete task");
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

        const moveSelect = document.createElement("select");
    moveSelect.className = "move-select";
    moveSelect.setAttribute("aria-label", "Move task");

    for (const col of columns) {
      const option = document.createElement("option");
      option.value = col.status;
      option.textContent = col.label;
      option.selected = col.status === task.status;
      moveSelect.append(option);
    }

    moveSelect.addEventListener("change", () => {
      moveTask(task.id, moveSelect.value);
    });

    meta.append(moveSelect);

    card.append(titleEl, meta, deleteBtn);
        if (task.task_type === "match") {
      const team = teamsById[task.opponent_id];
      if (team) {
        card.classList.add("match-card");
        card.prepend(createVsBanner(team));
                if (task.status === "done") {
          if (task.np_sets !== null && task.opp_sets !== null) {
            const won = task.np_sets > task.opp_sets;
            const result = document.createElement("span");
            result.className = "badge result " + (won ? "win" : "loss");
            result.textContent = (won ? "W " : "L ") + task.np_sets + "–" + task.opp_sets;
            meta.prepend(result);
          } else {
            card.append(createScoreForm(task));
          }
        }
      }
    }
        card.draggable = true;
    card.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", task.id);
      card.classList.add("dragging");
    });

    card.addEventListener("dragend", () => {
      card.classList.remove("dragging");
    });

    const list = document.querySelector(
      `[data-status="${task.status}"] .card-list`
    );
    list.appendChild(card);
  }
   document.querySelectorAll(".card-list").forEach((list) => {
    if (list.children.length === 0) {
      const status = list.closest(".column").dataset.status;

      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = emptyMessages[status];
      list.appendChild(empty);
    }
  });
}
const form = document.querySelector("#new-task-form");
const titleInput = document.querySelector("#new-task-title");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const priorityInput = document.querySelector("#new-task-priority");
  const dueInput = document.querySelector("#new-task-due");
  if (!title) return;

  const { error } = await db.from("tasks").insert({ title: title, priority: priorityInput.value, due_date: dueInput.value });

    if (error) {
    console.error("Could not add tasks:", error.message);
    return;
  }

  titleInput.value = "";
  loadTasks();
});
document.querySelectorAll(".column").forEach((column) => {
  column.addEventListener("dragover", (event) => {
    event.preventDefault();
    column.classList.add("drag-over");
  });

  column.addEventListener("dragleave", (event) => {
    if (!column.contains(event.relatedTarget)) {
      column.classList.remove("drag-over");
    }
  });

   column.addEventListener("drop", (event) => {
    event.preventDefault();
    column.classList.remove("drag-over");

    const taskId = event.dataTransfer.getData("text/plain");
    const newStatus = column.dataset.status;
    moveTask(taskId, newStatus);
  });
});
async function deleteTask(taskId) {
  const { error } = await db
    .from("tasks")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", taskId);

  if (error) {
    console.error("Could not delete task:", error.message);
    showMessage("Couldn't delete that task. Please try again.", "error");
    return;
  }

  loadTasks();
}
function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
async function moveTask(taskId, newStatus) {
  const { error } = await db
    .from("tasks")
        .update({
      status: newStatus,
      completed_at: newStatus === "done" ? new Date().toISOString() : null,
    })
    .eq("id", taskId);

  if (error) {
    console.error("Could not move and update task:", error.message);
    showMessage("Couldn't move that task. Please try again.", "error");
    return;
  }

  loadTasks();
}
const gameForm = document.querySelector("#new-game-form");
const opponentSelect = document.querySelector("#game-opponent");
const gameDateInput = document.querySelector("#game-date");

gameForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const team = teamsById[opponentSelect.value];
  if (!team) return;

  const { error } = await db.from("tasks").insert({
    title: "NP vs " + team.name,
    priority: "high",
    due_date: gameDateInput.value,
    task_type: "match",
    opponent_id: team.id,
  });

  if (error) {
    console.error("Could not add game:", error.message);
    showMessage("Couldn't add that game. Please try again.", "error");
    return;
  }

  gameForm.reset();
  loadTasks();
});
async function saveScore(taskId, npSets, oppSets) {
  const validScore =
    Math.max(npSets, oppSets) === 3 && Math.min(npSets, oppSets) <= 2;

  if (!validScore) {
    showMessage("Scores need one team with 3 sets and the other with 0–2.", "error");
    return;
  }
  const { error } = await db
    .from("tasks")
    .update({ np_sets: npSets, opp_sets: oppSets })
    .eq("id", taskId);

  if (error) {
    console.error("Could not add set scores:", error.message);
    showMessage("Couldn't add set scores. Please try again.", "error");
    return;
  }

  loadTasks();
}
document.querySelector("#reset-season-btn").addEventListener("click", async () => {
  const confirmed = confirm(
    "This will reset the season. Your season log will be cleared and your record will go back to 0–0. Unfinished tasks will stay on your board. Do you wish to proceed?"
  );
  if (!confirmed) return;

  const { error } = await db
    .from("tasks")
    .update({ archived: true })
    .eq("archived", false)
    .or("status.eq.done,deleted_at.not.is.null");

  if (error) {
    console.error("Could not reset season:", error.message);
    showMessage("Couldn't reset the season. Please try again.", "error");
    return;
  }

  loadTasks();
});
startGuestSession().then(loadTeams).then(loadTasks);
