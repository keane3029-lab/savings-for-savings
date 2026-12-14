const STORAGE_KEY = "savings-for-savings-goals";

let goals = loadGoals();

function loadGoals() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveGoals() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

function totalSaved(goal) {
  return goal.deposits.reduce((sum, d) => sum + d.amount, 0);
}

function formatMoney(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
    const percent = Math.min(100, (saved / goal.target) * 100);

    const el = document.createElement("article");
    el.className = "goal";
    el.innerHTML = `
      <header>
        <strong></strong>
        <button class="delete" data-action="delete-goal">remove</button>
      </header>
      <div class="bar"><div class="bar-fill" style="width: ${percent}%"></div></div>
      <p>${formatMoney(saved)} / ${formatMoney(goal.target)} (${percent.toFixed(1)}%)</p>
      <form class="deposit-form" data-goal-id="${goal.id}">
        <input type="number" min="0.01" step="0.01" placeholder="deposit amount" required>
        <button type="submit">deposit</button>
      </form>
      <ul class="deposits"></ul>
    `;

    el.querySelector("strong").textContent = goal.name;

    const list = el.querySelector(".deposits");
    goal.deposits.slice().reverse().forEach((d) => {
      const li = document.createElement("li");
      li.textContent = `${new Date(d.date).toLocaleDateString()} · +${formatMoney(d.amount)}`;
      list.appendChild(li);
    });

    el.querySelector('[data-action="delete-goal"]').addEventListener("click", () => {
      goals = goals.filter((g) => g.id !== goal.id);
      saveGoals();
      render();
    });

    el.querySelector(".deposit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.target.querySelector("input");
      const amount = parseFloat(input.value);
      if (!amount || amount <= 0) return;
      goal.deposits.push({ amount, date: new Date().toISOString() });
      saveGoals();
      render();
    });

    container.appendChild(el);
  });
}

document.getElementById("goal-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("goal-name").value.trim();
  const target = parseFloat(document.getElementById("goal-target").value);
  if (!name || !target || target <= 0) return;

  goals.push({
    id: Date.now().toString(),
    name,
    target,
    deposits: [],
  });
  saveGoals();
  e.target.reset();
  render();
});

render();
