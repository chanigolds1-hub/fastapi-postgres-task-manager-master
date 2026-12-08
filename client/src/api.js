import axios from "axios";

// כתובת השרת בפייתון
const API_URL = "http://127.0.0.1:8000";

// ---------- שמירת הטוקנים בדפדפן ----------
// localStorage = "מחסן" קטן בדפדפן שנשמר גם אחרי רענון הדף

export function getAccessToken() {
  return localStorage.getItem("access_token");
}

export function getRefreshToken() {
  return localStorage.getItem("refresh_token");
}

export function saveTokens(accessToken, refreshToken) {
  localStorage.setItem("access_token", accessToken);
  localStorage.setItem("refresh_token", refreshToken);
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

// ---------- axios מוגדר מראש ----------
// כל בקשה דרך api תלך אוטומטית לכתובת השרת
const api = axios.create({
  baseURL: API_URL,
});

// Interceptor לבקשות: לפני שכל בקשה יוצאת - מוסיף את הטוקן ב-header
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
// ---------- חידוש טוקן אוטומטי (Refresh Token) ----------

// אם כבר יש חידוש בתהליך - כל הבקשות מחכות לאותו חידוש
let refreshPromise = null;

async function refreshTokens() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error("אין refresh token");
  }
  // שימוש ב-axios הרגיל (לא ב-api) - כדי שהבקשה הזו לא תעבור שוב דרך ה-interceptor
  const response = await axios.post(`${API_URL}/refresh`, { refresh_token: refreshToken });
  saveTokens(response.data.access_token, response.data.refresh_token);
  return response.data.access_token;
}

// Interceptor לתשובות: אם השרת החזיר 401 - מנסים לחדש את הטוקן ולשלוח שוב
api.interceptors.response.use(
  (response) => response, // תשובה תקינה - מעבירים הלאה כמו שהיא
  async (error) => {
    const originalRequest = error.config;

    // לא מטפלים אם: זו לא שגיאת 401, או שכבר ניסינו פעם אחת, או שזו בקשת התחברות
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url === "/login"
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true; // מסמנים - כדי לא להיכנס ללולאה אינסופית

    try {
      if (!refreshPromise) {
        refreshPromise = refreshTokens().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;

      // שולחים שוב את הבקשה המקורית עם הטוקן החדש
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      // גם ה-refresh נכשל -> החיבור הסתיים לגמרי
      clearTokens();
      window.dispatchEvent(new Event("session-expired")); // מודיעים ל-AuthProvider
      return Promise.reject(refreshError);
    }
  }
);
export default api;