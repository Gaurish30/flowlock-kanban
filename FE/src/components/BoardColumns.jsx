import KanbanColumn from "./KanbanColumn";

export default function BoardColumns({ columns, tasks, blockers, pending, onEditTask, onDeleteTask }) {
  const titles = new Map(tasks.map((task) => [task.id, task.title]));

  return (
    <div className="kanban-grid">
      {columns.map(({ status }) => (
        <KanbanColumn
          key={status}
          status={status}
          tasks={tasks.filter((task) => task.status === status)}
          blockers={blockers}
          titles={titles}
          pending={pending}
          onEditTask={onEditTask}
          onDeleteTask={onDeleteTask}
        />
      ))}
    </div>
  );
}
