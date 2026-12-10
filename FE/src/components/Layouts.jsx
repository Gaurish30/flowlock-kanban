import { ChevronRight, FolderKanban, Kanban, Workflow } from "lucide-react";
import { Link, NavLink, Navigate, Outlet, useLocation, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../context/authContext";
import ProjectProvider from "../context/ProjectProvider";
import WorkspaceShell from "./WorkspaceShell";

export function SiteLayout() {
  return <Outlet />;
}

export function ProtectedLayout() {
  const { session } = useAuth();
  const { pathname } = useLocation();
  return session ? <WorkspaceShell /> : <Navigate to="/login" state={{ from: pathname }} replace />;
}

export function ProjectLayout() {
  const { projectId } = useParams();
  const { session } = useAuth();
  return <ProjectView projectId={projectId} token={session.token}><Outlet /></ProjectView>;
}

export function ProjectView({ projectId, token, client, children, projectsPath = "/projects", boardPath = "board", graphPath = "graph" }) {
  const { projects, notify } = useOutletContext();
  const title = projects?.find(({ id }) => id === projectId)?.title ?? "Project";

  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><Link to={projectsPath}>Projects</Link><ChevronRight size={13} /><span>{title}</span></div>
        <div className="page-title"><span className="project-icon"><FolderKanban size={20} /></span><h1 className="display-title">{title}</h1></div>
        <nav className="tabs" aria-label="Project">
          <NavLink to={boardPath}><Kanban size={16} /> Board</NavLink>
          <NavLink to={graphPath}><Workflow size={16} /> Graph</NavLink>
        </nav>
      </header>
      <div className="page-content">
        <ProjectProvider key={projectId} projectId={projectId} token={token} client={client} notify={notify}>{children}</ProjectProvider>
      </div>
    </>
  );
}
