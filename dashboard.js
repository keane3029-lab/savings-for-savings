const dashDb = window.supabase.createClient(
  window.SUPABASE_CONFIG.url,
  window.SUPABASE_CONFIG.publishableKey
);

const fmt = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function loadDashboard() {
  const status = document.getElementById("dash-status");
  const { data, error } = await dashDb
    .from("goals")
    .select("id, target, deposits(amount)");

  if (error) {
    status.textContent = "couldn't load goals. check the console";
    console.error(error);
    return;
  }

  let saved = 0;
  let target = 0;
  let hit = 0;

  data.forEach((g) => {
    const goalTarget = Number(g.target);
    const goalSaved = (g.deposits || []).reduce((sum, d) => sum + Number(d.amount), 0);
    target += goalTarget;
    saved += goalSaved;
    if (goalSaved >= goalTarget) hit += 1;
  });

  document.getElementById("total-saved").textContent = fmt(saved);
  document.getElementById("total-target").textContent = fmt(target);
  document.getElementById("goal-count").textContent = data.length;
  document.getElementById("goals-hit").textContent = hit;
  status.textContent = data.length ? "all your goals, combined" : "no goals yet";
}

loadDashboard();
