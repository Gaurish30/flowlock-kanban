import TaskCard from "./TaskCard";
export default function KanbanColumn({ title, tasks, onDeleteTask }) {
  return <section style={{ flex: 1, border: "1px solid gray", padding: 12 }}>
    <h2>{title}</h2>
    <p>{tasks.length} tasks</p>
    {tasks.map((task) => <TaskCard key={task.id} task={task} onDeleteTask={onDeleteTask} />)}
  </section>;
}
