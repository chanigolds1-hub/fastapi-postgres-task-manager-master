import { useState } from "react";
import { useAuth } from "../auth/authContext";
import { STATUS_LABELS, PRIORITY_LABELS } from "../constants";

const EMPTY_TASK = {
  title: "",
  description: "",
  status: "todo",
  priority: "low",
  project_id: "",
  user_id: "",
  due_date: "",
  estimated_hours: 1,
};

// טופס אחד גם להוספה וגם לעריכה.
// task = המשימה לעריכה (או null למשימה חדשה)
// onSave / onCancel = פונקציות שהדף שולח לטופס (כמו @Output() באנגולר)
export default function TaskForm({ task, projects, users, onSave, onCancel }) {
  const { isAdmin } = useAuth();

  // ערכים התחלתיים: משימה קיימת -> הערכים שלה, אחרת -> טופס ריק
  const [form, setForm] = useState(() =>
    task
      ? {
          ...task,
          description: task.description ?? "",
          project_id: task.project_id ?? "",
          user_id: task.user_id ?? "",
        }
      : EMPTY_TASK
  );

  // פונקציה אחת לכל השדות: לפי name של השדה מעדכנים את המפתח המתאים
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    // ממירים את הערכים מהטופס (תמיד טקסט) לסוגים שהשרת מצפה להם
    onSave({
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      project_id: form.project_id ? Number(form.project_id) : null,
      user_id: form.user_id ? Number(form.user_id) : null,
      due_date: form.due_date,
      estimated_hours: Number(form.estimated_hours),
    });
  }

  return (
    <form className="card task-form" onSubmit={handleSubmit}>
      <h3>{task ? "עריכת משימה" : "משימה חדשה"}</h3>

      <label>
        כותרת
        <input name="title" value={form.title} onChange={handleChange} required />
      </label>

      <label>
        תיאור
        <textarea name="description" value={form.description} onChange={handleChange} />
      </label>

      <label>
        סטטוס
        <select name="status" value={form.status} onChange={handleChange}>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      <label>
        עדיפות
        <select name="priority" value={form.priority} onChange={handleChange}>
          {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      <label>
        פרויקט
        <select name="project_id" value={form.project_id} onChange={handleChange}>
          <option value="">ללא פרויקט</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>

      {/* רק מנהל משייך משימה למשתמש אחר. משתמש רגיל - המשימה תמיד שלו (השרת קובע) */}
      {isAdmin && (
        <label>
          משויך ל
          <select name="user_id" value={form.user_id} onChange={handleChange}>
            <option value="">ללא שיוך</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </label>
      )}

      <label>
        תאריך יעד
        <input type="date" name="due_date" value={form.due_date} onChange={handleChange} required />
      </label>

      <label>
        הערכת שעות
        <input
          type="number"
          min="1"
          name="estimated_hours"
          value={form.estimated_hours}
          onChange={handleChange}
          required
        />
      </label>

      <div className="actions">
        <button type="submit">שמירה</button>
        <button type="button" className="secondary" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </form>
  );
}