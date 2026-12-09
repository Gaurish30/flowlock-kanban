import { ChevronRight, FolderKanban, Kanban } from "lucide-react";
import { Link, NavLink, Navigate, Outlet, useLocation, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../context/authContext";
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
  const { projects } = useOutletContext();
  const title = projects?.find(({ id }) => id === projectId)?.title ?? "Project";

  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><Link to="/projects">Projects</Link><ChevronRight size={13} /><span>{title}</span></div>
        <div className="page-title"><span className="project-icon"><FolderKanban size={20} /></span><h1>{title}</h1></div>
        <nav className="tabs" aria-label="Project">
          <NavLink to="board"><Kanban size={16} /> Board</NavLink>
        </nav>
      </header>
      <div className="page-content">
        <Outlet />
      </div>
    </>
  );
}
