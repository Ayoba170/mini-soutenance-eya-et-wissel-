const $ = (selector) => document.querySelector(selector);
let dashboard = {subjects: [], tasks: []};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function toast(message) {
  const el = $("#toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
async function api(url, options = {}) {
  const response = await fetch(url, {headers: {"Content-Type":"application/json"}, ...options});
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Une erreur est survenue.");
  return body;
}
function subjectName(id) { return dashboard.subjects.find(s => s.id === id)?.name || "Sans matière"; }

async function refresh() {
  dashboard = await api("/api/dashboard");
  const {stats} = dashboard;
  $("#subject-count").textContent = stats.subjects;
  $("#task-count").textContent = stats.tasks;
  $("#done-count").textContent = stats.completed;
  $("#progress-value").textContent = `${stats.progress}%`;
  $("#progress-bar").style.width = `${stats.progress}%`;

  const list = $("#task-list");
  if (!dashboard.tasks.length) list.innerHTML = '<div class="empty-state">Aucune tâche pour le moment. Ajoute ton premier objectif !</div>';
  else list.innerHTML = dashboard.tasks.map(task => `
    <div class="task-row">
      <input class="task-check" type="checkbox" data-toggle="${escapeHtml(task.id)}" ${task.done ? "checked" : ""} aria-label="Terminer la tâche">
      <div class="task-main"><div class="task-title ${task.done ? "done" : ""}">${escapeHtml(task.title)}</div>
      <div class="task-meta">${escapeHtml(subjectName(task.subject_id))} · ${task.due_date ? "Échéance : "+escapeHtml(task.due_date) : "Sans échéance"}</div></div>
      <span class="priority ${task.priority.toLowerCase()}">${escapeHtml(task.priority)}</span>
      <button class="delete-btn" data-delete="${escapeHtml(task.id)}" aria-label="Supprimer">×</button>
    </div>`).join("");

  const subjects = $("#subject-list");
  subjects.innerHTML = dashboard.subjects.length ? dashboard.subjects.map(s => `
    <div class="subject-item"><span class="subject-dot" style="background:${escapeHtml(s.color)}"></span><span>${escapeHtml(s.name)}</span><small>${dashboard.tasks.filter(t => t.subject_id === s.id).length} tâche(s)</small><button class="delete-btn" data-subject-delete="${escapeHtml(s.id)}" aria-label="Supprimer la matière">×</button></div>`).join("") : '<div class="empty-state">Aucune matière ajoutée.</div>';
  $("#task-subject").innerHTML = '<option value="">Sans matière</option>' + dashboard.subjects.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join("");
}
$("#today").textContent = new Intl.DateTimeFormat("fr-FR", {weekday:"long", day:"numeric", month:"long"}).format(new Date());

$("#subject-form").addEventListener("submit", async e => {
  e.preventDefault();
  try { await api("/api/subjects", {method:"POST", body:JSON.stringify({name:$("#subject-name").value})}); $("#subject-name").value=""; await refresh(); toast("Matière ajoutée !"); }
  catch(err) { toast(err.message); }
});
$("#open-subject").addEventListener("click", () => { $("#subject-name").focus(); $("#subjects").scrollIntoView({behavior:"smooth"}); });
$("#open-task").addEventListener("click", () => $("#task-dialog").showModal());
document.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => $("#"+btn.dataset.close).close()));
$("#task-form").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/tasks", {method:"POST", body:JSON.stringify({
      title:$("#task-title").value, subject_id:$("#task-subject").value,
      due_date:$("#task-date").value, priority:$("#task-priority").value
    })});
    e.target.reset(); $("#task-dialog").close(); await refresh(); toast("Tâche enregistrée !");
  } catch(err) { toast(err.message); }
});
$("#task-list").addEventListener("change", async e => {
  if (e.target.matches("[data-toggle]")) {
    try { await api(`/api/tasks/${e.target.dataset.toggle}`, {method:"PATCH", body:JSON.stringify({done:e.target.checked})}); await refresh(); }
    catch(err) { toast(err.message); }
  }
});
document.addEventListener("click", async e => {
  const taskId = e.target.dataset.delete, subjectId = e.target.dataset.subjectDelete;
  try {
    if (taskId) { await api(`/api/tasks/${taskId}`, {method:"DELETE"}); await refresh(); toast("Tâche supprimée."); }
    if (subjectId) { await api(`/api/subjects/${subjectId}`, {method:"DELETE"}); await refresh(); toast("Matière supprimée."); }
  } catch(err) { toast(err.message); }
});
$("#weather-form").addEventListener("submit", async e => {
  e.preventDefault(); const city = $("#city-input").value.trim(); $("#weather-result").textContent = "Chargement…";
  try {
    const w = await api(`/api/weather?city=${encodeURIComponent(city)}`);
    $("#weather-result").innerHTML = `<div class="weather-main">${escapeHtml(w.temperature)}°C</div><div><b>${escapeHtml(w.city)}, ${escapeHtml(w.country)}</b> — ${escapeHtml(w.description)}</div><div class="weather-detail">Ressenti ${escapeHtml(w.feels_like)}°C · Humidité ${escapeHtml(w.humidity)}% · Vent ${escapeHtml(w.wind)} km/h</div>`;
  } catch(err) { $("#weather-result").textContent = err.message; }
});
refresh().catch(err => toast(err.message));
$("#weather-form").dispatchEvent(new Event("submit", {cancelable:true}));

const chatMessages = document.querySelector("#chat-messages");
  const el=document.createElement("div"); el.className=`chat-bubble ${role}${error?" error":""}`;
  el.textContent=text; chatMessages.appendChild(el); chatMessages.scrollTop=chatMessages.scrollHeight; return el;
}
  const q=text.trim(); if(!q) return;
  try {
}
});
