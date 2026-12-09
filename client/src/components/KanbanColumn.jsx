import { useDroppable } from "@dnd-kit/react";
import TaskCard from "./TaskCard";

function KanbanColumn({ title, status, tasks, blockers, onDeleteTask }) {
  const { ref, isDropTarget } = useDroppable({
    id: status,
  });

  return (
    <div
      ref={ref}
      style={{
        flex: 1,
        minWidth: "180px",
        minHeight: "400px",
        padding: "10px",
        border: "1px solid gray",
        backgroundColor: isDropTarget ? "#dbeafe" : "#f5f5f5",
      }}
    >
      <h2>{title}</h2>
      <p>{tasks.length} tasks</p>

      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          locked={blockers.get(task.id).length > 0}
          onDeleteTask={onDeleteTask}
        />
      ))}
    </div>
  );
}

export default KanbanColumn;
