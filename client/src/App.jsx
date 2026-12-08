import { useAuth } from "./auth/authContext";
import LoginPage from "./pages/LoginPage";

export default function App() {
  const { isLoggedIn, user, logout } = useAuth();

  if (!isLoggedIn) {
    return <LoginPage />;
  }

  return (
    <div>
      <h1>שלום! את מחוברת</h1>
      <p>מזהה: {user.id} | תפקיד: {user.role}</p>
      <button onClick={logout}>יציאה</button>
    </div>
  );
}