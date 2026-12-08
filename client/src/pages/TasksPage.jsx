import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../auth/authContext";
import TaskForm from "../components/TaskForm";
import { STATUS_LABELS, PRIORITY_LABELS } from "../constants";

export default function TasksPage() {
  const { canEdit } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // מצב הטופס: null = סגור, "new" = משימה חדשה, אובייקט משימה = עריכה
  const [editing, setEditing] = useState(null);

  // טוענים 3 דברים במקביל: משימות, פרויקטים (לשמות) ומשתמשים (לשמות)
  useEffect(() => {
    Promise.all([api.get("/tasks"), api.get("/projects"), api.get("/users")])
      .then(([tasksRes, projectsRes, usersRes]) => {
        setTasks(tasksRes.data);
        setProjects(projectsRes.data);
        setUsers(usersRes.data);
      })
      .catch(() => setError("שגיאה בטעינת המשימות"))
      .finally(() => setLoading(false));
  }, []);

  function projectName(id) {
    return projects.find((p) => p.id === id)?.name ?? "-";
  }

  function userName(id) {
    return users.find((u) => u.id === id)?.name ?? "-";
  }

  async function handleSave(data) {
    try {
      if (editing === "new") {
        const response = await api.post("/tasks", data);
        setTasks([...tasks, response.data]);
      } else {
        const response = await api.put(`/tasks/${editing.id}`, data);
        // מחליפים במערך רק את המשימה שנערכה
        setTasks(tasks.map((t) => (t.id === editing.id ? response.data : t)));
      }
      setEditing(null);
    } catch (err) {
      alert(err.response?.data?.detail || "שגיאה בשמירת המשימה");
    }
  }

  async function handleDelete(task) {
    if (!confirm(`למחוק את המשימה "${task.title}"?`)) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      setTasks(tasks.filter((t) => t.id !== task.id));
    } catch (err) {
      alert(err.response?.data?.detail || "שגיאה במחיקת המשימה");
    }
  }

  if (loading) return <p>טוען...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h2>משימות</h2>

      {/* הרשאות בצד הקליינט: מזכיר (קריאה בלבד) לא רואה את הכפתור */}
      {canEdit && !editing && <button onClick={() => setEditing("new")}>+ משימה חדשה</button>}

      {editing && (
        <TaskForm
          key={editing === "new" ? "new" : editing.id}
          task={editing === "new" ? null : editing}
          projects={projects}
          users={users}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}

      {tasks.length === 0 ? (
        <p>אין משימות להצגה.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>כותרת</th>
              <th>סטטוס</th>
              <th>עדיפות</th>
              <th>פרויקט</th>
              <th>משויך ל</th>
              <th>תאריך יעד</th>
              <th>שעות</th>
              {canEdit && <th>פעולות</th>}
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id}>
                <td>{task.title}</td>
                <td>{STATUS_LABELS[task.status] ?? task.status}</td>
                <td>{PRIORITY_LABELS[task.priority] ?? task.priority}</td>
                <td>{projectName(task.project_id)}</td>
                <td>{userName(task.user_id)}</td>
                <td>{task.due_date ? new Date(task.due_date).toLocaleDateString("he-IL") : "-"}</td>
                <td>{task.estimated_hours}</td>

                {/* הרשאות בצד הקליינט: כפתורי עריכה ומחיקה רק למי שמורשה */}
                {canEdit && (
                  <td>
                    <div className="actions">
                      <button onClick={() => setEditing(task)}>עריכה</button>
                      <button className="danger" onClick={() => handleDelete(task)}>
                        מחיקה
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}