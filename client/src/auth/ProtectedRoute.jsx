import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./authContext";

// roles - רשימת התפקידים המורשים. אם לא מעבירים - כל משתמש מחובר מורשה
export default function ProtectedRoute({ roles }) {
  const { isLoggedIn, user } = useAuth();
  const location = useLocation();

  // 1. לא מחובר -> לדף הכניסה (וזוכרים לאן רצה להגיע, כדי לחזור לשם אחרי הכניסה)
  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // 2. מחובר, אבל התפקיד שלו לא ברשימה -> 403
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  // 3. הכול תקין -> מציגים את הדף המבוקש
  return <Outlet />;
}