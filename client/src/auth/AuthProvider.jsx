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

// כמה זמן בלי פעילות עד יציאה אוטומטית (במילישניות): 15 דקות
const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

// אילו פעולות נחשבות "פעילות"
const ACTIVITY_EVENTS = ["mousemove", "keydown", "click", "scroll"];

export default function AuthProvider({ children }) {
  // ערך התחלתי: אם כבר יש טוקן שמור (למשל אחרי רענון הדף) - המשתמש נשאר מחובר
  const [user, setUser] = useState(() => userFromToken(getAccessToken()));
  const [logoutMessage, setLogoutMessage] = useState(""); // הודעה לדף הכניסה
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

  // יציאה אוטומטית אחרי 15 דקות ללא פעילות
  useEffect(() => {
    if (!user) return; // הטיימר פועל רק כשמישהו מחובר

    let timerId;

    function resetTimer() {
      clearTimeout(timerId); // מבטלים את הספירה הקודמת
        timerId = setTimeout(() => {
        clearTokens();
        setLogoutMessage("נותקת אוטומטית אחרי 15 דקות ללא פעילות");
        setUser(null); // ProtectedRoute יעביר לדף הכניסה לבד
      }, IDLE_TIMEOUT_MS);
    }

    // כל פעילות -> מתחילים לספור מחדש
    ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer(); // מתחילים לספור מיד

    // ניקוי: כשהמשתמש יוצא (user משתנה) - מבטלים טיימר והאזנות
    return () => {
      clearTimeout(timerId);
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [user]);

  async function login(username, password) {
    // השרת (OAuth2PasswordRequestForm) מצפה לנתונים בפורמט של טופס, לא JSON
    const form = new URLSearchParams();
    form.append("username", username);
    form.append("password", password);

    const response = await api.post("/login", form);
    saveTokens(response.data.access_token, response.data.refresh_token);
    setUser(userFromToken(response.data.access_token));
    setLogoutMessage(""); // התחבר מחדש - מוחקים את ההודעה הישנה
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
    logoutMessage,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}