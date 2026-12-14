const { url, publishableKey } = window.SUPABASE_CONFIG;
const db = window.supabase.createClient(url, publishableKey);

const GOAL_EMOJIS = ["🎯", "🏠", "✈️", "🚗", "💻", "🎮", "🎸", "🐶", "🌴", "🎓"];

let goals = [];

async function loadGoals() {
  const { data, error } = await db
    .from("goals")
    .select("id, name, target, deposits(id, amount, created_at)")
    .order("created_at", { ascending: true });

  if (error) {
    console.error(error);
    return;
  }

  goals = data.map((g) => ({
    id: g.id,
    name: g.name,
    target: Number(g.target),
    deposits: (g.deposits || [])
      .map((d) => ({ id: d.id, amount: Number(d.amount), date: d.created_at }))
      .sort((a, b) => new Date(a.date) - new Date(b.date)),
  }));
  render();
}

function totalSaved(goal) {
  return goal.deposits.reduce((sum, d) => sum + d.amount, 0);
}

function formatMoney(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function emojiFor(name) {
  const sum = [...name].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return GOAL_EMOJIS[sum % GOAL_EMOJIS.length];
}

function render() {
  const container = document.getElementById("goals");
  container.innerHTML = "";

  if (goals.length === 0) {
    container.innerHTML = '<p class="tagline">no goals yet. add one above.</p>';
    return;
  }

  goals.forEach((goal) => {
    const saved = totalSaved(goal);
    const rawPercent = (saved / goal.target) * 100;
    const percent = Math.min(100, rawPercent);
    const hitGoal = rawPercent >= 100;

    const el = document.createElement("article");
    el.className = "goal";
    el.innerHTML = `
      <header>
        <strong></strong>
        <button class="delete" data-action="delete-goal">remove</button>
      </header>
      <div class="bar"><div class="bar-fill" style="width: ${percent}%"></div></div>
      <p class="percent-line">${formatMoney(saved)} / ${formatMoney(goal.target)}</p>
      <p class="big-percent">${rawPercent.toFixed(1)}%</p>
      <form class="deposit-form">
        <input type="number" min="0.01" step="0.01" placeholder="deposit amount" required>
        <button type="submit">deposit</button>
      </form>
      <ul class="deposits"></ul>
    `;

    el.querySelector("strong").textContent = `${emojiFor(goal.name)} ${goal.name}`;

    const fill = el.querySelector(".bar-fill");
    if (hitGoal) {
      fill.style.background = "linear-gradient(90deg, #fbbf24, #fde68a)";
      fill.style.boxShadow = "0 0 12px rgba(251, 191, 36, 0.6)";
      el.querySelector(".big-percent").textContent = "🏆 goal hit";
      el.querySelector(".big-percent").style.color = "#fbbf24";
    }

    const list = el.querySelector(".deposits");
    goal.deposits.slice().reverse().forEach((d) => {
      const li = document.createElement("li");
      li.textContent = `${new Date(d.date).toLocaleDateString()} · +${formatMoney(d.amount)}`;
      list.appendChild(li);
    });

    el.querySelector('[data-action="delete-goal"]').addEventListener("click", async () => {
      const { error } = await db.from("goals").delete().eq("id", goal.id);
      if (error) return console.error(error);
      await loadGoals();
    });

    el.querySelector(".deposit-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = e.target.querySelector("input");
      const amount = parseFloat(input.value);
      if (!amount || amount <= 0) return;
      const { error } = await db.from("deposits").insert({ goal_id: goal.id, amount });
      if (error) return console.error(error);
      await loadGoals();
    });

    container.appendChild(el);
  });
}

document.getElementById("goal-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("goal-name").value.trim();
  const target = parseFloat(document.getElementById("goal-target").value);
  if (!name || !target || target <= 0) return;

  const { error } = await db.from("goals").insert({ name, target });
  if (error) return console.error(error);
  e.target.reset();
  await loadGoals();
});

loadGoals();
