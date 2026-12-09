import DependencyGraph from "./DependencyGraph";
import { useState } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import KanbanColumn from "./KanbanColumn";
import TaskForm from "./TaskForm";

const columns = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Under Review", status: "under-review" },
  { title: "Done", status: "done" },
];

function KanbanBoard() {
  const [tasks, setTasks] = useState([]);

  function addTask(newTask) {
    setTasks((prevTasks) => [...prevTasks, newTask]);
  }
  function deleteTask(taskId) {
    setTasks((previous) => previous.filter((task) => task.id !== taskId));
  }

  function moveTask(taskId, newStatus) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === taskId
          ? { ...task, status: newStatus }
          : task
      )
    );
  }

  function handleDragEnd(event) {
    if (event.canceled) return;

    const { source, target } = event.operation;

    if (!source || !target) return;

    moveTask(source.id, target.id);
  }

  return (
    <div>
      <TaskForm onAddTask={addTask} />

      <DragDropProvider onDragEnd={handleDragEnd}>
        <div style={{ display: "flex", gap: "20px" }}>
          {columns.map((column) => (
            <KanbanColumn
              key={column.status}
              title={column.title}
              status={column.status}
              tasks={tasks.filter(
                (task) => task.status === column.status
              )}
              onDeleteTask={deleteTask}
            />
          ))}
        </div>
      </DragDropProvider>
      <DependencyGraph tasks={tasks} edges={[]} />
    </div>
  );
}

export default KanbanBoard;
