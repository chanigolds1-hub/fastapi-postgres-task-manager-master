import { createContext, useContext } from "react";

// ה"מחסן" המשותף של מצב ההתחברות
export const AuthContext = createContext(null);

// קיצור נוח: כל קומפוננטה תכתוב useAuth() כדי לקבל את המידע
export function useAuth() {
  return useContext(AuthContext);
}