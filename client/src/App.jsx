import ProjectGraph from "./pages/ProjectViews";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { ProjectLayout, ProtectedLayout, SiteLayout } from "./components/Layouts";
import AuthForm from "./pages/AuthForm";
import ProjectsPage from "./pages/ProjectsPage";
import KanbanBoard from "./components/KanbanBoard";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<Navigate to="/projects" replace />} />
            <Route path="login" element={<AuthForm key="login" />} />
            <Route path="register" element={<AuthForm key="register" register />} />
            <Route element={<ProtectedLayout />}>
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/:projectId" element={<ProjectLayout />}>
                <Route index element={<Navigate to="board" replace />} />
                <Route path="board" element={<KanbanBoard />} />
                <Route path="graph" element={<ProjectGraph />} />
              </Route>
            </Route>
            <Route path="*" element={<p>Page not found.</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
