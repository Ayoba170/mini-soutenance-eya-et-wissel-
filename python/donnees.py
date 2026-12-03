"""Gestion des données locales de StudyMate (fichier JSON)."""
import json
from pathlib import Path
from threading import Lock
from uuid import uuid4
from datetime import datetime

DATA_FILE = Path(__file__).with_name("data.json")
_LOCK = Lock()

DEFAULT_DATA = {"subjects": [], "tasks": []}


def load_data():
    with _LOCK:
        if not DATA_FILE.exists():
            save_data(DEFAULT_DATA)
        try:
            content = json.loads(DATA_FILE.read_text(encoding="utf-8"))
            if not isinstance(content, dict):
                raise ValueError("Le fichier JSON doit contenir un objet.")
            content.setdefault("subjects", [])
            content.setdefault("tasks", [])
            return content
        except (json.JSONDecodeError, ValueError):
            # Sauvegarde de secours pour ne pas écraser silencieusement les données.
            backup = DATA_FILE.with_suffix(".corrupt.json")
            DATA_FILE.replace(backup)
            save_data(DEFAULT_DATA)
            return DEFAULT_DATA.copy()


def save_data(data):
    """Écrit les données de façon atomique pour limiter les fichiers incomplets."""
    with _LOCK:
        temp_file = DATA_FILE.with_suffix(".tmp")
        temp_file.write_text(
            json.dumps(data, ensure_ascii=False, indent=2),
            encoding="utf-8"
        )
        temp_file.replace(DATA_FILE)


def add_subject(name, color="#4f46e5"):
    name = name.strip()
    if not name:
        raise ValueError("Le nom de la matière est obligatoire.")
    data = load_data()
    if any(s["name"].casefold() == name.casefold() for s in data["subjects"]):
        raise ValueError("Cette matière existe déjà.")
    subject = {"id": str(uuid4()), "name": name, "color": color}
    data["subjects"].append(subject)
    save_data(data)
    return subject


def delete_subject(subject_id):
    data = load_data()
    data["subjects"] = [s for s in data["subjects"] if s["id"] != subject_id]
    # Les tâches restent présentes, mais leur matière est dissociée.
    for task in data["tasks"]:
        if task.get("subject_id") == subject_id:
            task["subject_id"] = ""
    save_data(data)


def add_task(title, subject_id="", due_date="", priority="Normale"):
    title = title.strip()
    if not title:
        raise ValueError("Le titre de la tâche est obligatoire.")
    if priority not in {"Basse", "Normale", "Haute"}:
        priority = "Normale"
    data = load_data()
    if subject_id and not any(s["id"] == subject_id for s in data["subjects"]):
        raise ValueError("La matière sélectionnée n'existe pas.")
    task = {
        "id": str(uuid4()),
        "title": title,
        "subject_id": subject_id,
        "due_date": due_date,
        "priority": priority,
        "done": False,
        "created_at": datetime.now().isoformat(timespec="seconds")
    }
    data["tasks"].insert(0, task)
    save_data(data)
    return task


def update_task(task_id, updates):
    data = load_data()
    task = next((t for t in data["tasks"] if t["id"] == task_id), None)
    if task is None:
        raise ValueError("Tâche introuvable.")
    if "done" in updates:
        task["done"] = bool(updates["done"])
    if "title" in updates:
        title = str(updates["title"]).strip()
        if not title:
            raise ValueError("Le titre ne peut pas être vide.")
        task["title"] = title
    save_data(data)
    return task


def delete_task(task_id):
    data = load_data()
    data["tasks"] = [t for t in data["tasks"] if t["id"] != task_id]
    save_data(data)


def get_dashboard_data():
    data = load_data()
    total = len(data["tasks"])
    completed = sum(1 for t in data["tasks"] if t.get("done"))
    return {
        **data,
        "stats": {
            "subjects": len(data["subjects"]),
            "tasks": total,
            "completed": completed,
            "progress": round(completed / total * 100) if total else 0
        }
    }
