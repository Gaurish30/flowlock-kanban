import { useEffect, useMemo, useRef, useState } from "react";
import { ProjectContext } from "./projectContext";
import api, { apiErrorMessage } from "../services/api";
import { normalizeColumns, normalizeTasks, tasksToEdges } from "../services/normalize";
import { getTaskBlockers } from "../utils/graphUtils";
import { projectTaskActions } from "../services/projectTasks";
import { Feedback } from "../components/Ui";

const successMessages = {
  create: "Task created.", edit: "Task updated.", remove: "Task deleted.",
  move: "Task moved.", addDependency: "Dependency added.", removeDependency: "Dependency removed.",
};

export default function ProjectProvider({ projectId, token, client = api, children, notify }) {
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");
  const [writeError, setWriteError] = useState("");
  const [pending, setPending] = useState(false);
  const activeRequest = useRef(null);
  const writing = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    activeRequest.current = controller;
    const options = { signal: controller.signal };

    Promise.all([
      client.get(`/columns/project/${projectId}`, options),
      client.get(`/tasks/project/${projectId}`, options),
    ])
      .then(([columnResponse, taskResponse]) => {
        if (controller.signal.aborted) return;
        const columns = normalizeColumns(columnResponse.data);
        const tasks = normalizeTasks(taskResponse.data, columns);
        setProject({ columns, tasks });
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(apiErrorMessage(failure));
      });

    return () => controller.abort();
  }, [client, projectId, token]);

  async function runTaskAction(action, ...args) {
    const signal = activeRequest.current?.signal;
    if (!project || !signal || signal.aborted || writing.current) return false;

    writing.current = true;
    setPending(true);
    setWriteError("");
    try {
      const actions = projectTaskActions(client, projectId, project, signal);
      const tasks = await actions[action](...args);
      if (signal.aborted || !tasks) return false;
      setProject({ ...project, tasks });
      notify(successMessages[action]);
      return true;
    } catch (failure) {
      if (!signal.aborted) setWriteError(apiErrorMessage(failure));
      return false;
    } finally {
      writing.current = false;
      if (!signal.aborted) setPending(false);
    }
  }

  const graph = useMemo(() => {
    if (!project) return null;
    try {
      const edges = tasksToEdges(project.tasks);
      return { edges, blockers: getTaskBlockers(project.tasks, edges) };
    } catch (failure) {
      return { error: apiErrorMessage(failure) };
    }
  }, [project]);

  if (error || graph?.error) return <Feedback tone="error">{error || graph.error}</Feedback>;
  if (!project) return <Feedback>Loading project…</Feedback>;

  return (
    <ProjectContext.Provider value={{ ...project, ...graph, pending, runTaskAction, writeError, clearWriteError: () => setWriteError("") }}>
      {pending && <Feedback>Saving changes…</Feedback>}
      {writeError && <Feedback tone="error">{writeError}</Feedback>}
      {children}
    </ProjectContext.Provider>
  );
}
