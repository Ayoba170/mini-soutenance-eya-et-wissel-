
const $ = (selector) => document.querySelector(selector);

let dashboard = { subjects: [], tasks: [], stats: {} };

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function toast(message) {
  const el = $("#toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => el.classList.remove("show"), 2600);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.error || "Une erreur est survenue.");
  }

  return body;
}

function subjectName(id) {
  return dashboard.subjects.find(s => s.id === id)?.name || "Sans matière";
}

async function refresh() {
  dashboard = await api("/api/dashboard");

  const stats = dashboard.stats || {};

  $("#subject-count").textContent = stats.subjects ?? 0;
  $("#task-count").textContent = stats.tasks ?? 0;
  $("#done-count").textContent = stats.completed ?? 0;
  $("#progress-value").textContent = `${stats.progress ?? 0}%`;
  $("#progress-bar").style.width = `${stats.progress ?? 0}%`;

  const list = $("#task-list");

  if (!dashboard.tasks.length) {
    list.innerHTML =
      '<div class="empty-state">Aucune tâche pour le moment. Ajoute ton premier objectif !</div>';
  } else {
    list.innerHTML = dashboard.tasks.map(task => `
      <div class="task-row">
        <input class="task-check"
          type="checkbox"
          data-toggle="${escapeHtml(task.id)}"
          ${task.done ? "checked" : ""}
          aria-label="Terminer la tâche">

        <div class="task-main">
          <div class="task-title ${task.done ? "done" : ""}">
            ${escapeHtml(task.title)}
          </div>
          <div class="task-meta">
            ${escapeHtml(subjectName(task.subject_id))} ·
            ${task.due_date
              ? "Échéance : " + escapeHtml(task.due_date)
              : "Sans échéance"}
          </div>
        </div>

        <span class="priority ${escapeHtml(String(task.priority || "").toLowerCase())}">
          ${escapeHtml(task.priority)}
        </span>

        <button class="delete-btn"
          data-delete="${escapeHtml(task.id)}"
          aria-label="Supprimer">×</button>
      </div>
    `).join("");
  }

  const subjects = $("#subject-list");

  subjects.innerHTML = dashboard.subjects.length
    ? dashboard.subjects.map(s => `
      <div class="subject-item">
        <span class="subject-dot"
          style="background:${escapeHtml(s.color)}"></span>
        <span>${escapeHtml(s.name)}</span>
        <small>
          ${dashboard.tasks.filter(t => t.subject_id === s.id).length}
          tâche(s)
        </small>
        <button class="delete-btn"
          data-subject-delete="${escapeHtml(s.id)}"
          aria-label="Supprimer la matière">×</button>
      </div>
    `).join("")
    : '<div class="empty-state">Aucune matière ajoutée.</div>';

  $("#task-subject").innerHTML =
    '<option value="">Sans matière</option>' +
    dashboard.subjects.map(s => `
      <option value="${escapeHtml(s.id)}">
        ${escapeHtml(s.name)}
      </option>
    `).join("");
}

// Date du jour
$("#today").textContent = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long"
}).format(new Date());

// Ajouter une matière
$("#subject-form").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await api("/api/subjects", {
      method: "POST",
      body: JSON.stringify({
        name: $("#subject-name").value.trim()
      })
    });

    $("#subject-name").value = "";
    await refresh();
    toast("Matière ajoutée !");
  } catch (err) {
    toast(err.message);
  }
});

// Ouvrir le formulaire matière
$("#open-subject").addEventListener("click", () => {
  $("#subject-name").focus();
  $("#subjects").scrollIntoView({ behavior: "smooth" });
});

// Ouvrir le formulaire tâche
$("#open-task").addEventListener("click", () => {
  $("#task-dialog").showModal();
});

// Fermer les fenêtres
document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => {
    $("#" + btn.dataset.close).close();
  });
});

// Ajouter une tâche
$("#task-form").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await api("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: $("#task-title").value.trim(),
        subject_id: $("#task-subject").value,
        due_date: $("#task-date").value,
        priority: $("#task-priority").value
      })
    });

    e.target.reset();
    $("#task-dialog").close();

    await refresh();
    toast("Tâche enregistrée !");
  } catch (err) {
    toast(err.message);
  }
});

// Terminer une tâche
$("#task-list").addEventListener("change", async e => {
  if (!e.target.matches("[data-toggle]")) return;

  try {
    await api(`/api/tasks/${encodeURIComponent(e.target.dataset.toggle)}`, {
      method: "PATCH",
      body: JSON.stringify({ done: e.target.checked })
    });

    await refresh();
  } catch (err) {
    toast(err.message);
    await refresh();
  }
});

// Supprimer une tâche ou une matière
document.addEventListener("click", async e => {
  const taskId = e.target.dataset.delete;
  const subjectId = e.target.dataset.subjectDelete;

  try {
    if (taskId) {
      await api(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "DELETE"
      });

      await refresh();
      toast("Tâche supprimée.");
    }

    if (subjectId) {
      await api(`/api/subjects/${encodeURIComponent(subjectId)}`, {
        method: "DELETE"
      });

      await refresh();
      toast("Matière supprimée.");
    }
  } catch (err) {
    toast(err.message);
  }
});

// Météo
$("#weather-form").addEventListener("submit", async e => {
  e.preventDefault();

  const city = $("#city-input").value.trim();

  if (!city) {
    toast("Entre le nom d'une ville.");
    return;
  }

  $("#weather-result").textContent = "Chargement…";

  try {
    const w = await api(
      `/api/weather?city=${encodeURIComponent(city)}`
    );

    $("#weather-result").innerHTML = `
      <div class="weather-main">
        ${escapeHtml(w.temperature)}°C
      </div>
      <div>
        <b>${escapeHtml(w.city)}, ${escapeHtml(w.country)}</b> —
        ${escapeHtml(w.description)}
      </div>
      <div class="weather-detail">
        Ressenti ${escapeHtml(w.feels_like)}°C ·
        Humidité ${escapeHtml(w.humidity)}% ·
        Vent ${escapeHtml(w.wind)} km/h
      </div>
    `;
  } catch (err) {
    $("#weather-result").textContent = err.message;
  }
});

// Initialisation
refresh().catch(err => toast(err.message));
