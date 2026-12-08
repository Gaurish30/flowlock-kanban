import { useProject } from "../context/projectContext";
import DependencyGraph from "../components/DependencyGraph";

export default function ProjectGraph() {
  const { tasks, edges, blockers, pending, runTaskAction } = useProject();
  return (
    <>
      <DependencyGraph
        tasks={tasks}
        edges={edges}
        blockers={blockers}
        pending={pending}
        onAddDependency={(connection) => runTaskAction("addDependency", connection)}
        onDeleteDependency={(edge) => runTaskAction("removeDependency", edge)}
      />
    </>
  );
}
