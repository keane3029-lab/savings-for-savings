const { url, publishableKey } = window.SUPABASE_CONFIG;
const db = window.supabase.createClient(url, publishableKey);

let goals = [];

async function loadGoals() {
  const { data, error } = await db
    .from("goals")
    .select("id, name, emoji, target, deposits(id, amount, created_at), schedules(id, frequency, weekday, amount, created_at)")
    .order("created_at", { ascending: true });

  if (error) {
    console.error(error);
    return;
  }

  goals = data.map((g) => {
    const raw = Array.isArray(g.schedules) ? g.schedules[0] : g.schedules;
    return {
      id: g.id,
      name: g.name,
      emoji: g.emoji || "🎯",
      target: Number(g.target),
      deposits: (g.deposits || [])
        .map((d) => ({ id: d.id, amount: Number(d.amount), date: d.created_at }))
        .sort((a, b) => new Date(a.date) - new Date(b.date)),
      plan: raw
        ? { id: raw.id, frequency: raw.frequency, weekday: raw.weekday, amount: Number(raw.amount), created_at: raw.created_at }
        : null,
    };
  });
  render();
}

function totalSaved(goal) {
  return goal.deposits.reduce((sum, d) => sum + d.amount, 0);
}

function formatMoney(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function planBlockHTML(goal) {
  if (!goal.plan) {
    const dayOptions = WEEKDAY_NAMES.map((name, i) => `<option value="${i}">${name}</option>`).join("");
    return `
      <details class="plan">
        <summary>set up a saving plan</summary>
        <form class="plan-form">
          <select class="plan-frequency">
            <option value="weekly">every week</option>
            <option value="payday">every payday</option>
          </select>
          <select class="plan-weekday">${dayOptions}</select>
          <input class="plan-amount" type="number" min="0.01" step="0.01" placeholder="amount each time" required>
          <button type="submit">save plan</button>
        </form>
      </details>
    `;
  }

  const status = planStatus(goal.plan, goal.deposits);
  const statusClass = status.isBehind ? "plan-status nudge" : "plan-status";
  return `
    <div class="plan">
      <p class="plan-line">saving ${describePlan(goal.plan)}</p>
      <p class="${statusClass}">${nudgeText(status, goal.plan)}</p>
      <button class="link-button" data-action="remove-plan" type="button">stop plan</button>
    </div>
  `;
}

function render() {
  const container = document.getElementById("goals");
  container.innerHTML = "";

  if (goals.length === 0) {
    container.innerHTML = '<p class="tagline">no goals yet. add one above.</p>';
    return;
  }

  const behindCount = goals.filter((g) => g.plan && planStatus(g.plan, g.deposits).isBehind).length;
  if (behindCount > 0) {
    const banner = document.createElement("p");
    banner.className = "nudge-banner";
    banner.textContent = `heads up: ${behindCount} ${behindCount === 1 ? "goal is" : "goals are"} behind plan. no cap, catch up when you can.`;
    container.appendChild(banner);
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
      ${planBlockHTML(goal)}
      <form class="deposit-form">
        <input type="number" min="0.01" step="0.01" placeholder="deposit amount" required>
        <button type="submit">deposit</button>
      </form>
      <ul class="deposits"></ul>
    `;

    el.querySelector("strong").textContent = `${goal.emoji} ${goal.name}`;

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

    const removePlanBtn = el.querySelector('[data-action="remove-plan"]');
    if (removePlanBtn) {
      removePlanBtn.addEventListener("click", async () => {
        const { error } = await db.from("schedules").delete().eq("goal_id", goal.id);
        if (error) return console.error(error);
        await loadGoals();
      });
    }

    const planForm = el.querySelector(".plan-form");
    if (planForm) {
      const frequencySelect = planForm.querySelector(".plan-frequency");
      const weekdaySelect = planForm.querySelector(".plan-weekday");
      const syncWeekday = () => {
        weekdaySelect.hidden = frequencySelect.value !== "weekly";
      };
      frequencySelect.addEventListener("change", syncWeekday);
      syncWeekday();

      planForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const amount = parseFloat(planForm.querySelector(".plan-amount").value);
        if (!amount || amount <= 0) return;
        const frequency = frequencySelect.value;
        const row = {
          goal_id: goal.id,
          frequency,
          weekday: frequency === "weekly" ? Number(weekdaySelect.value) : null,
          amount,
          // the plan starts counting from the moment it is saved
          created_at: new Date().toISOString(),
        };
        const { error } = await db.from("schedules").upsert(row, { onConflict: "goal_id" });
        if (error) return console.error(error);
        await loadGoals();
      });
    }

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
  const emoji = document.getElementById("goal-emoji").value.trim() || "🎯";
  const name = document.getElementById("goal-name").value.trim();
  const target = parseFloat(document.getElementById("goal-target").value);
  if (!name || !target || target <= 0) return;

  const { error } = await db.from("goals").insert({ name, target, emoji });
  if (error) return console.error(error);
  e.target.reset();
  document.getElementById("goal-emoji").value = "🎯";
  await loadGoals();
});

loadGoals();
