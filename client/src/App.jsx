import KanbanColumn from "./components/KanbanColumn";
const sampleTasks = [{ id: "sample", title: "Prepare demo", description: "Check the board." }];
export default function App() {
  return <main><h1>FlowLock Kanban</h1><KanbanColumn title="To Do" tasks={sampleTasks} /></main>;
}
