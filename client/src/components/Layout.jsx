import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/authContext";

const ROLE_NAMES = {
  admin: "מנהל",
  secretary: "מזכיר",
  user: "משתמש",
};

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <>
      <nav className="navbar">
        <strong>ניהול משימות</strong>
        <NavLink to="/tasks">משימות</NavLink>
        <NavLink to="/projects">פרויקטים</NavLink>

        {/* הרשאות בצד הקליינט: רק מנהל רואה את הקישור */}
        {isAdmin && <NavLink to="/users">משתמשים</NavLink>}

        <span className="spacer" />
        <span>מחובר/ת כ: {ROLE_NAMES[user.role]}</span>
        <button className="secondary" onClick={handleLogout}>
          יציאה
        </button>
      </nav>

      <main className="page">
        <Outlet />
      </main>
    </>
  );
}       