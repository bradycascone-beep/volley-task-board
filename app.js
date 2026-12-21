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

function renderTasks(tasks) {
  // Empty every column first, so cards don't get added twice
  document.querySelectorAll(".card-list").forEach((list) => {
    list.innerHTML = "";
  });

  for (const task of tasks) {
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
  const { error } = await db.from("tasks").delete().eq("id", taskId);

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
    .update({ status: newStatus })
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

startGuestSession().then(loadTeams).then(loadTasks);
