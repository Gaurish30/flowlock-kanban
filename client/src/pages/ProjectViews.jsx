import { useProject } from "../context/projectContext";
import DependencyGraph from "../components/DependencyGraph";
export default function ProjectGraph() {
  const { tasks, edges, blockers } = useProject();
  return <DependencyGraph tasks={tasks} edges={edges} blockers={blockers} pending />;
}
