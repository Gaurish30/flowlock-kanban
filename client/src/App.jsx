import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { useAuth } from "./context/authContext";
import AuthForm from "./pages/AuthForm";
import KanbanBoard from "./components/KanbanBoard";

function SignedInBoard() {
  const { session, logout } = useAuth();
  const { projectId } = useParams();
  return session ? <main><button type="button" onClick={logout}>Log out</button><h1>{projectId ? "Project board" : "FlowLock Kanban"}</h1><KanbanBoard key={projectId} /></main> : <Navigate to="/login" replace />;
}

export default function App() {
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<AuthForm key="login" />} />
    <Route path="/register" element={<AuthForm key="register" register />} />
    <Route path="/projects">
      <Route index element={<SignedInBoard />} />
      <Route path=":projectId/board" element={<SignedInBoard />} />
    </Route>
    <Route path="*" element={<Navigate to="/projects" replace />} />
  </Routes></AuthProvider></BrowserRouter>;
}
