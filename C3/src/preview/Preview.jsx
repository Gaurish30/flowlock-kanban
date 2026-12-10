import { lazy, Suspense, useState } from "react";
import { NavLink, Navigate, Route, Routes, useMatch, useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import KanbanBoard from "../components/KanbanBoard";
import { ProjectView } from "../components/Layouts";
import { WorkspaceView } from "../components/WorkspaceShell";
import { AuthFormView } from "../pages/AuthForm";
import ProjectsPage from "../pages/ProjectsPage";
import { Feedback } from "../components/Ui";
import { createPreviewClient, previewUser } from "./previewData";

const projectsPath = "/preview/projects";
const ProjectGraph = lazy(() => import("../pages/ProjectViews"));
const loginPath = "/preview/login";
const registerPath = "/preview/register";
const projectHref = (page, id) => `/preview/${page}?project=${encodeURIComponent(id)}`;
const boardHref = (id) => projectHref("board", id);

function PreviewWorkspace({ client }) {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const showingProjects = useMatch(projectsPath);
  const activeId = showingProjects ? undefined : query.get("project") ?? "launch";

  return (
    <WorkspaceView
      client={client}
      user={previewUser}
      logout={() => navigate(loginPath)}
      activeId={activeId}
      projectsPath={projectsPath}
      boardHref={boardHref}
    />
  );
}

function PreviewProject({ client, children }) {
  const [query] = useSearchParams();
  const { projects } = useOutletContext();
  const requested = query.get("project");
  const projectId = requested ?? projects?.find(({ id }) => id === "launch")?.id ?? projects?.[0]?.id;

  if (!projectId) {
    return projects ? <Navigate to={projectsPath} replace /> : null;
  }

  return (
    <ProjectView
      projectId={projectId}
      client={client}
      projectsPath={projectsPath}
      boardPath={boardHref(projectId)}
      graphPath={projectHref("graph", projectId)}
    >
      {children}
    </ProjectView>
  );
}

function PreviewAuth({ register = false }) {
  const navigate = useNavigate();
  return (
    <AuthFormView
      register={register}
      loginPath={loginPath}
      registerPath={registerPath}
      onSubmitCredentials={() => register
        ? navigate(loginPath, { state: { registered: true } })
        : navigate(projectsPath)}
    />
  );
}

export default function Preview() {
  const [client] = useState(createPreviewClient);

  return (
    <>
      <nav aria-label="Development preview" className="flex flex-wrap items-center gap-3 border-b-2 border-ink bg-white px-4 py-2 text-sm">
        <strong>UI preview · changes reset on reload</strong>
        {[["Projects", projectsPath], ["Board", "/preview/board"], ["Graph", "/preview/graph"], ["Login", loginPath], ["Register", registerPath]].map(([label, path]) => (
          <NavLink key={path} to={path} className="underline">{label}</NavLink>
        ))}
      </nav>
      <Routes>
        <Route path="/preview/login" element={<PreviewAuth key="login" />} />
        <Route path="/preview/register" element={<PreviewAuth key="register" register />} />
        <Route element={<PreviewWorkspace client={client} />}>
          <Route path={projectsPath} element={<ProjectsPage />} />
          <Route path="/preview/board" element={<PreviewProject client={client}><KanbanBoard /></PreviewProject>} />
          <Route path="/preview/graph" element={<PreviewProject client={client}><Suspense fallback={<Feedback>Loading graph…</Feedback>}><ProjectGraph /></Suspense></PreviewProject>} />
        </Route>
        <Route path="*" element={<Navigate to={projectsPath} replace />} />
      </Routes>
    </>
  );
}
