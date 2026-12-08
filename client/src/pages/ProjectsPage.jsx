import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../auth/authContext";

export default function ProjectsPage() {
  const { isAdmin } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // טופס הוספה
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // טעינת הפרויקטים מהשרת - פעם אחת כשהדף נפתח (כמו ngOnInit)
  useEffect(() => {
    api
      .get("/projects")
      .then((response) => setProjects(response.data))
      .catch(() => setError("שגיאה בטעינת הפרויקטים"))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      const response = await api.post("/projects", { name, description });
      setProjects([...projects, response.data]); // מוסיפים את החדש לרשימה הקיימת
      setName("");
      setDescription("");
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.detail || "שגיאה ביצירת הפרויקט");
    }
  }

  if (loading) return <p>טוען...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h2>פרויקטים</h2>

      {/* הרשאות בצד הקליינט: רק מנהל רואה את הכפתור */}
      {isAdmin && !showForm && (
        <button onClick={() => setShowForm(true)}>+ פרויקט חדש</button>
      )}

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <label>
            שם הפרויקט
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            תיאור
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="actions">
            <button type="submit">שמירה</button>
            <button type="button" className="secondary" onClick={() => setShowForm(false)}>
              ביטול
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <p>אין פרויקטים להצגה.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>שם</th>
              <th>תיאור</th>
              <th>נוצר בתאריך</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>{project.id}</td>
                <td>{project.name}</td>
                <td>{project.description}</td>
                <td>{new Date(project.created_at).toLocaleDateString("he-IL")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}