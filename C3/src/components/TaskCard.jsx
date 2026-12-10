import { useDraggable } from "@dnd-kit/react";
import { Ellipsis, GripVertical, Lock, Pencil, Trash2 } from "lucide-react";

export default function TaskCard({ task, blockerNames, pending, onEditTask, onDeleteTask }) {
  const { ref, handleRef, isDragging } = useDraggable({ id: task.id, disabled: pending });

  function choose(event, action) {
    const menu = event.currentTarget.closest("details");
    menu.open = false;
    menu.querySelector("summary").focus();
    action(task);
  }

  return (
    <article ref={ref} className={`task-card ${isDragging ? "dragging" : ""}`}>
      <div className="task-header">
        <button type="button" className="icon-button drag-handle" ref={handleRef} disabled={pending} aria-label={`Drag ${task.title}`} title="Drag task"><GripVertical size={16} /></button>
        <h4 className="min-w-0 flex-1 break-words font-medium">{task.title}</h4>
        <details className="action-menu" onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary").focus();
          }
        }}>
          <summary className="icon-button" aria-label={`Actions for ${task.title}`}><Ellipsis size={17} /></summary>
          <div className="menu-panel">
            <button type="button" disabled={pending} onClick={(event) => choose(event, onEditTask)}><Pencil size={14} /> Edit task</button>
            <button type="button" disabled={pending} onClick={(event) => choose(event, onDeleteTask)}><Trash2 size={14} /> Delete task</button>
          </div>
        </details>
      </div>
      {task.description && <p className="task-description">{task.description}</p>}
      {blockerNames.length > 0 && <p className="lock-note"><Lock size={13} className="shrink-0" aria-hidden="true" /><span><strong>Locked</strong> · Blocked by {blockerNames.join(", ")}</span></p>}
    </article>
  );
}
