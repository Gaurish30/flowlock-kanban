import { useState } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import KanbanColumn from "./KanbanColumn";
import TaskForm from "./TaskForm";
import DependencyGraph from "./DependencyGraph";
import { wouldCreateCycle } from "../utils/graphUtils";

const columns = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Under Review", status: "under-review" },
  { title: "Done", status: "done" },
];

function KanbanBoard() {
  const [tasks, setTasks] = useState([]);
  const [edges, setEdges] = useState([]);

  function addTask(newTask) {
    setTasks((prevTasks) => [...prevTasks, newTask]);
  }
  function addDependency(connection) {
    const { source, target } = connection;

    setEdges((prevEdges) => {
      const exists = prevEdges.some(
        (edge) => edge.source === source && edge.target === target
      );

      if (exists || wouldCreateCycle(prevEdges, source, target)) {
        return prevEdges;
      }

      return [...prevEdges, { id: `${source}-${target}`, source, target }];
    });
  }

function deleteDependency(edgeId) {
  setEdges((prevEdges) =>
    prevEdges.filter((edge) => edge.id !== edgeId)
  );
}

  function deleteTask(taskId) {
  setTasks((prevTasks) =>
    prevTasks.filter((task) => task.id !== taskId)
  );

  setEdges((prevEdges) =>
    prevEdges.filter(
      (edge) =>
        edge.source !== String(taskId) &&
        edge.target !== String(taskId)
    )
  );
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
            <DependencyGraph
            tasks={tasks}
            edges={edges}
            onAddDependency={addDependency}
            onDeleteDependency={deleteDependency}
            />
             </div>
  );
}

export default KanbanBoard;
