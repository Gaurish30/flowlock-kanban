import { useState } from "react";
import KanbanColumn from "./KanbanColumn";
import TaskForm from "./TaskForm";
const columns = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Under Review", status: "under-review" },
  { title: "Done", status: "done" },
];
export default function KanbanBoard() {
  const [tasks, setTasks] = useState([]);
  function addTask(task) {
    setTasks((current) => [...current, task]);
  }
  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }
  return <>
    <TaskForm onAddTask={addTask} />
    <div style={{ display: "flex", gap: 20 }}>
      {columns.map(({ status, title }) => <KanbanColumn key={status} title={title} onDeleteTask={deleteTask} tasks={tasks.filter((task) => task.status === status)} />)}
    </div>
  </>;
}
