import { useEffect, useRef, useState } from "react";
import { FolderKanban, LayoutGrid, LogOut, Menu, Plus } from "lucide-react";
import { NavLink, Outlet, useMatch, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import api, { apiErrorMessage } from "../services/api";
import { normalizeProject } from "../services/normalize";
import { Brand, ConfirmDialog, Feedback, Modal } from "./Ui";

export default function WorkspaceShell() {
  const { session, logout } = useAuth();
  const activeId = useMatch("/projects/:projectId/*")?.params.projectId;
  return <WorkspaceView user={session.user} logout={logout} activeId={activeId} />;
}

const projectBoardHref = (id) => `/projects/${id}/board`;

export function WorkspaceView({ user, logout, activeId, client = api, projectsPath = "/projects", boardHref = projectBoardHref }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    client.get("/projects", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setProjects(data.map(normalizeProject));
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setLoadError(apiErrorMessage(failure));
          setProjects([]);
        }
      });
    return () => controller.abort();
  }, [client]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function openCreate() {
    setError("");
    setDialog({ type: "create" });
    setSidebarOpen(false);
  }

  function openDelete(project) {
    setError("");
    setDialog({ type: "delete", project });
  }

  async function writeProject(operation) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError("");
    try {
      await operation();
      setDialog(null);
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  function createProject(fields) {
    return writeProject(async () => {
      const { data } = await client.post("/projects", fields);
      const project = normalizeProject(data.project);
      setProjects((current) => [project, ...(current ?? [])]);
      setNotice("Project created.");
    });
  }

  function deleteProject(project) {
    return writeProject(async () => {
      await client.delete(`/projects/${project.id}`);
      setProjects((current) => current.filter(({ id }) => id !== project.id));
      setNotice("Project deleted.");
      if (activeId === project.id) navigate(projectsPath);
    });
  }

  const account = user.name || user.email || "Account";

  return (
    <div className="workspace">
      <div className="mobile-bar">
        <Brand />
        <button className="icon-button" type="button" aria-label="Toggle sidebar" aria-expanded={sidebarOpen} aria-controls="project-sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={19} /></button>
      </div>
      <aside id="project-sidebar" className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="desktop-brand"><Brand /></div>
        <nav className="sidebar-nav" aria-label="Workspace">
          <NavLink to={projectsPath} end onClick={() => setSidebarOpen(false)}><LayoutGrid size={16} /> All projects</NavLink>
          <div className="sidebar-heading">
            <span>Projects</span>
            <button type="button" className="icon-button" aria-label="New project" disabled={projects === null} onClick={openCreate}><Plus size={16} /></button>
          </div>
          {projects === null && <p className="sidebar-note">Loading projects…</p>}
          {projects?.length === 0 && <p className="sidebar-note">{loadError ? "Projects unavailable" : "No projects yet"}</p>}
          {projects?.map((project) => (
            <NavLink key={project.id} to={boardHref(project.id)} className={() => activeId === project.id ? "selected" : ""} onClick={() => setSidebarOpen(false)}>
              <FolderKanban size={16} /><span className="truncate">{project.title}</span>
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <span className="avatar">{account[0].toUpperCase()}</span>
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{account}</div>{user.email && <div className="truncate text-xs text-muted">{user.email}</div>}</div>
          <button type="button" className="icon-button" title="Log out" aria-label="Log out" onClick={logout}><LogOut size={16} /></button>
        </div>
      </aside>
      <main className="workspace-main">
        <Outlet context={{ projects, loadError, openCreate, openDelete, notify: setNotice, user, boardHref }} />
      </main>
      {notice && <div className="toast"><Feedback tone="success">{notice}</Feedback></div>}
      {dialog?.type === "create" && <ProjectDialog onClose={() => setDialog(null)} onSave={createProject} busy={busy} error={error} />}
      {dialog?.type === "delete" && <ConfirmDialog title="Delete project?" onClose={() => setDialog(null)} onConfirm={() => deleteProject(dialog.project)} busy={busy} error={error}>“{dialog.project.title}” and its tasks will be permanently deleted.</ConfirmDialog>}
    </div>
  );
}

function ProjectDialog({ onClose, onSave, busy, error }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [validation, setValidation] = useState("");
  return (
    <Modal title="New project" onClose={onClose} busy={busy}>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim()) { setValidation("Enter a project title."); return; }
        setValidation("");
        onSave({ title: title.trim(), description: description.trim() });
      }}>
        <fieldset className="form-stack" disabled={busy}>
          <label>Project title<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} rows={3} /></label>
          {(validation || error) && <Feedback tone="error">{validation || error}</Feedback>}
          <div className="dialog-actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary" type="submit">{busy ? "Creating…" : "Create project"}</button></div>
        </fieldset>
      </form>
    </Modal>
  );
}
