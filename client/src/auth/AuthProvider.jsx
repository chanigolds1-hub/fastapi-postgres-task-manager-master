import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import api, { getAccessToken, saveTokens, clearTokens } from "../api";
import { AuthContext } from "./authContext";

// מפענחת את הטוקן ומחזירה { id, role }, או null אם אין טוקן / הוא לא תקין
function userFromToken(token) {
  if (!token) return null;
  try {
    const payload = jwtDecode(token);
    return { id: Number(payload.sub), role: payload.role };
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }) {
  // ערך התחלתי: אם כבר יש טוקן שמור (למשל אחרי רענון הדף) - המשתמש נשאר מחובר
  const [user, setUser] = useState(() => userFromToken(getAccessToken()));
  const navigate = useNavigate();

  // api.js מודיע כשה-refresh token נכשל -> מנתקים ומעבירים לדף 401
  useEffect(() => {
    function handleSessionExpired() {
      setUser(null);
      navigate("/401", { replace: true });
    }

    window.addEventListener("session-expired", handleSessionExpired);
    // ניקוי: מסירים את ההאזנה כשהקומפוננטה נעלמת (כמו ngOnDestroy)
    return () => window.removeEventListener("session-expired", handleSessionExpired);
  }, [navigate]);
  async function login(username, password) {
    // השרת (OAuth2PasswordRequestForm) מצפה לנתונים בפורמט של טופס, לא JSON
    const form = new URLSearchParams();
    form.append("username", username);
    form.append("password", password);

    const response = await api.post("/login", form);
    saveTokens(response.data.access_token, response.data.refresh_token);
    setUser(userFromToken(response.data.access_token));
  }

  function logout() {
    clearTokens();
    setUser(null);
  }

  // כל מה שנכנס ל"מחסן" - זמין לכל קומפוננטה דרך useAuth()
  const value = {
    user,
    isLoggedIn: user !== null,
    isAdmin: user?.role === "admin",
    canEdit: user?.role === "admin" || user?.role === "user", // מזכיר - קריאה בלבד
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}