import { useState } from "react";
import { useAuth } from "../auth/authContext";

export default function LoginPage() {
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault(); // מונע מהדפדפן לרענן את הדף בשליחת הטופס
    setError("");
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      // השרת מחזיר הודעה בעברית ב-detail. אם אין תשובה בכלל - השרת כבוי
      setError(err.response?.data?.detail || "אין חיבור לשרת");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="card" onSubmit={handleSubmit}>
        <h1>כניסה למערכת</h1>

        <label>
          שם משתמש
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
        </label>

        <label>
          סיסמה
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {/* מציג את השגיאה רק אם יש שגיאה */}
        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "מתחבר..." : "כניסה"}
        </button>
      </form>
    </div>
  );
}