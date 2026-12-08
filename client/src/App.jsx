import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import ProjectsPage from "./pages/ProjectsPage";
import TasksPage from "./pages/TasksPage";
import UsersPage from "./pages/UsersPage";
import { NotFoundPage, UnauthorizedPage, ForbiddenPage } from "./pages/ErrorPages";

export default function App() {
  return (
    <Routes>
      {/* ----- דפים פתוחים לכולם ----- */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/401" element={<UnauthorizedPage />} />
      <Route path="/403" element={<ForbiddenPage />} />

      {/* ----- דפים למשתמש מחובר בלבד ----- */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/tasks" replace />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/projects" element={<ProjectsPage />} />

          {/* ----- למנהל בלבד ----- */}
          <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      {/* ----- כל כתובת אחרת ----- */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}