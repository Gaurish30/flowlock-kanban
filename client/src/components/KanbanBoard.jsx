import KanbanColumn from "./KanbanColumn";
const columns = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Under Review", status: "under-review" },
  { title: "Done", status: "done" },
];
const tasks = [{ id: "sample", title: "Prepare demo", description: "Check the board.", status: "todo" }];
export default function KanbanBoard() {
  return <div style={{ display: "flex", gap: 20 }}>
    {columns.map(({ status, title }) => <KanbanColumn key={status} title={title} tasks={tasks.filter((task) => task.status === status)} />)}
  </div>;
}
