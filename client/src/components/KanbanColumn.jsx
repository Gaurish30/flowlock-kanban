import { useDroppable } from "@dnd-kit/react";
import TaskCard from "./TaskCard";
import TaskStatus from "./TaskStatus";

export default function KanbanColumn({ status, tasks, blockers, titles, pending, onEditTask, onDeleteTask }) {
  const { ref, isDropTarget } = useDroppable({ id: status, disabled: pending });

  return (
    <section ref={ref} className={`kanban-column ${isDropTarget ? "drop-target" : ""}`}>
      <h3 className={`column-heading status-${status}`}><TaskStatus status={status} /><span className="task-count">{tasks.length}</span></h3>
      <div className="column-tasks">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} blockerNames={blockers.get(String(task.id)).map((id) => titles.get(id) ?? "Missing task")} pending={pending} onEditTask={onEditTask} onDeleteTask={onDeleteTask} />
        ))}
        {tasks.length === 0 && <p className="empty-column">No tasks</p>}
      </div>
    </section>
  );
}
