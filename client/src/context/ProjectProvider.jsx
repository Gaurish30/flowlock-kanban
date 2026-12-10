import { useEffect, useMemo, useState } from "react";
import { ProjectContext } from "./projectContext";
import api, { apiErrorMessage } from "../services/api";
import { normalizeColumns, normalizeTasks, tasksToEdges } from "../services/normalize";
import { getTaskBlockers } from "../utils/graphUtils";
import { Feedback } from "../components/Ui";

export default function ProjectProvider({ projectId, token, children }) {
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    Promise.all([
      api.get(`/columns/project/${projectId}`, options),
      api.get(`/tasks/project/${projectId}`, options),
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
  }, [projectId, token]);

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
    <ProjectContext.Provider value={{ ...project, ...graph }}>
      {children}
    </ProjectContext.Provider>
  );
}
