console.log("VolleyLife board is running!");
const SUPABASE_URL = "https://cninigteztvohsabpfbw.supabase.co";
const SUPABASE_KEY = "sb_publishable_XeuFS2oRuL_Can-2iB_Pzw_ykIG5CpX";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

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
  const { data, error } = await db
    .from("tasks")
    .select("*")
    .order("created_at");

  if (error) {
    console.error("Could not load tasks:", error.message);
    return;
  }

  renderTasks(data);
}

function renderTasks(tasks) {
  // Empty every column first, so cards don't get added twice
  document.querySelectorAll(".card-list").forEach((list) => {
    list.innerHTML = "";
  });

  for (const task of tasks) {
    const card = document.createElement("div");
    card.className = "card";
    card.textContent = task.title;

    const list = document.querySelector(
      `[data-status="${task.status}"] .card-list`
    );
    list.appendChild(card);
  }
}

startGuestSession().then(loadTasks);
