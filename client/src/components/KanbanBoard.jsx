import { useState } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import KanbanColumn from "./KanbanColumn";
import TaskForm from "./TaskForm";
import DependencyGraph from "./DependencyGraph";
import { findBlockedProgressedTask, getTaskBlockers, wouldCreateCycle } from "../utils/graphUtils";

const columns = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Under Review", status: "under-review" },
  { title: "Done", status: "done" },
];

function KanbanBoard() {
  const [tasks, setTasks] = useState([]);
  const [edges, setEdges] = useState([]);

  const blockers = getTaskBlockers(tasks, edges);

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

      if (findBlockedProgressedTask(tasks, [...prevEdges, { source, target }])) return prevEdges;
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
    const task = tasks.find(({ id }) => id === taskId);
    if (!task) return;
    const rank = (status) => columns.findIndex((column) => column.status === status);
    if (rank(newStatus) > rank(task.status) && blockers.get(task.id).length) return;
    const proposed = tasks.map((item) => item.id === taskId ? { ...item, status: newStatus } : item);
    if (task.status === "done" && findBlockedProgressedTask(proposed, edges)) return;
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
              blockers={blockers}
              onDeleteTask={deleteTask}
            />
          ))}
        </div>
      </DragDropProvider>
            <DependencyGraph
            tasks={tasks}
            edges={edges}
            blockers={blockers}
            onAddDependency={addDependency}
            onDeleteDependency={deleteDependency}
            />
             </div>
  );
}

export default KanbanBoard;
