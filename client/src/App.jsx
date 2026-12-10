import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { ProjectLayout, ProtectedLayout, SiteLayout } from "./components/Layouts";
import AuthForm from "./pages/AuthForm";
import ProjectsPage from "./pages/ProjectsPage";
import KanbanBoard from "./components/KanbanBoard";
import { Feedback } from "./components/Ui";

const ProjectGraph = lazy(() => import("./pages/ProjectViews"));
const Preview = import.meta.env.DEV ? lazy(() => import("./preview/Preview")) : null;

function AppContent() {
  const { pathname } = useLocation();

  if (import.meta.env.DEV && Preview && (pathname === "/preview" || pathname.startsWith("/preview/"))) {
    return <Suspense fallback={<Feedback>Loading preview…</Feedback>}><Preview /></Suspense>;
  }

  return (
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
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
