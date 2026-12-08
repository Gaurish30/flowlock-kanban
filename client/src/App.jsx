import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { ProjectLayout, ProtectedLayout, SiteLayout } from "./components/Layouts";
import AuthForm from "./pages/AuthForm";
import ProjectsPage from "./pages/ProjectsPage";
import KanbanBoard from "./components/KanbanBoard";
import { Feedback } from "./components/Ui";

const ProjectGraph = lazy(() => import("./pages/ProjectViews"));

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
                <Route path="graph" element={<Suspense fallback={<Feedback>Loading graph…</Feedback>}><ProjectGraph /></Suspense>} />
              </Route>
            </Route>
            <Route path="*" element={<p>Page not found.</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
