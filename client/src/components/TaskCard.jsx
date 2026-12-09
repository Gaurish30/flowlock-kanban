import { useDraggable } from "@dnd-kit/react";

function TaskCard({ task, locked, onDeleteTask }) {
  const { ref, handleRef } = useDraggable({
    id: task.id,
  });

  return (
    <div ref={ref} style={{ border: "1px solid gray", padding: "10px" }}>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
      {locked && <strong>Locked by prerequisites</strong>}

      <button ref={handleRef} style={{ cursor: "grab" }}>
        Drag
      </button>

      <button onClick={() => onDeleteTask(task.id)}>
        Delete
      </button>
    </div>
  );
}

export default TaskCard;
