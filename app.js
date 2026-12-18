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

startGuestSession();