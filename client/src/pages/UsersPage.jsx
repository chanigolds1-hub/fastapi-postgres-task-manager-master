import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../auth/authContext";

const ROLE_NAMES = {
  admin: "מנהל",
  secretary: "מזכיר",
  user: "משתמש",
};

const EMPTY_USER = { name: "", email: "", userName: "", password: "", role: "user" };

export default function UsersPage() {
  const { user: currentUser } = useAuth(); // שינוי שם: כדי לא להתבלבל עם users

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_USER);

  useEffect(() => {
    api
      .get("/users")
      .then((response) => setUsers(response.data))
      .catch(() => setError("שגיאה בטעינת המשתמשים"))
      .finally(() => setLoading(false));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleCreate(e) {
    e.preventDefault();
    try {
      const response = await api.post("/users", form);
      setUsers([...users, response.data]);
      setForm(EMPTY_USER);
      setShowForm(false);
    } catch (err) {
      const detail = err.response?.data?.detail;
      // שגיאת ולידציה של FastAPI (למשל אימייל לא תקין) מגיעה כמערך
      alert(typeof detail === "string" ? detail : "נתונים לא תקינים - בדקי את השדות");
    }
  }

  async function handleDelete(u) {
    if (!confirm(`למחוק את המשתמש "${u.name}"?`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      setUsers(users.filter((x) => x.id !== u.id));
    } catch (err) {
      alert(err.response?.data?.detail || "שגיאה במחיקת המשתמש");
    }
  }

  if (loading) return <p>טוען...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h2>משתמשים</h2>

      {!showForm && <button onClick={() => setShowForm(true)}>+ משתמש חדש</button>}

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <label>
            שם מלא
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>
          <label>
            אימייל
            <input type="email" name="email" value={form.email} onChange={handleChange} required />
          </label>
          <label>
            שם משתמש
            <input name="userName" value={form.userName} onChange={handleChange} required />
          </label>
          <label>
            סיסמה
            <input type="password" name="password" value={form.password} onChange={handleChange} required />
          </label>
          <label>
            תפקיד
            <select name="role" value={form.role} onChange={handleChange}>
              {Object.entries(ROLE_NAMES).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <div className="actions">
            <button type="submit">שמירה</button>
            <button type="button" className="secondary" onClick={() => setShowForm(false)}>
              ביטול
            </button>
          </div>
        </form>
      )}

      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>שם</th>
            <th>שם משתמש</th>
            <th>אימייל</th>
            <th>תפקיד</th>
            <th>פעולות</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.name}</td>
              <td>{u.userName}</td>
              <td>{u.email}</td>
              <td>{ROLE_NAMES[u.role] ?? u.role}</td>
              <td>
                {/* מנהל לא מוחק את עצמו */}
                {u.id !== currentUser.id && (
                  <button className="danger" onClick={() => handleDelete(u)}>
                    מחיקה
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}