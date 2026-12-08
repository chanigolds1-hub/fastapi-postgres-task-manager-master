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

export default api;