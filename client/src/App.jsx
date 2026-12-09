import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { useAuth } from "./context/authContext";
import AuthForm from "./pages/AuthForm";
import KanbanBoard from "./components/KanbanBoard";

function SignedInBoard() {
  const { session, logout } = useAuth();
  return session ? <main><button type="button" onClick={logout}>Log out</button><KanbanBoard /></main> : <Navigate to="/login" replace />;
}

export default function App() {
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<AuthForm key="login" />} />
    <Route path="/register" element={<AuthForm key="register" register />} />
    <Route path="/projects" element={<SignedInBoard />} />
    <Route path="*" element={<Navigate to="/projects" replace />} />
  </Routes></AuthProvider></BrowserRouter>;
}
