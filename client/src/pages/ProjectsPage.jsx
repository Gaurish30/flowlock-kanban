import { ArrowUpRight, FolderKanban, Plus, Trash2 } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { EmptyState, Feedback } from "../components/Ui";

export default function ProjectsPage() {
  const { session } = useAuth();
  const { projects, loadError, openCreate, openDelete } = useOutletContext();

  return (
    <>
      <header className="page-header">
        <div className="breadcrumb">Workspace</div>
        <div className="section-heading">
          <div><h1 className="text-2xl font-semibold tracking-tight">Projects</h1><p className="text-sm text-muted">Open a project to view its board and dependencies.</p></div>
          <button type="button" className="btn primary" disabled={projects === null} onClick={openCreate}><Plus size={17} /> New project</button>
        </div>
      </header>
      <section className="page-content">
        {loadError && <Feedback tone="error">{loadError}</Feedback>}
        {projects === null && <Feedback>Loading projects…</Feedback>}
        {projects?.length === 0 && !loadError && <EmptyState icon={FolderKanban} title="No projects yet"><button className="btn" type="button" onClick={openCreate}><Plus size={16} /> Create project</button></EmptyState>}
        {projects?.length > 0 && (
          <ul className="project-grid">
            {projects.map((project) => (
              <li className="project-card" key={project.id}>
                <Link className="project-card-link" to={`/projects/${project.id}/board`}>
                  <span className="project-icon"><FolderKanban size={18} /></span>
                  <span className="min-w-0 flex-1"><span className="block break-words font-semibold">{project.title}</span>{project.description && <span className="mt-1 block break-words text-sm text-muted">{project.description}</span>}</span>
                  <ArrowUpRight size={16} className="text-muted shrink-0" />
                </Link>
                {project.ownerId === session.user.id && <button className="icon-button" type="button" aria-label={`Delete ${project.title}`} onClick={() => openDelete(project)}><Trash2 size={15} /></button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
