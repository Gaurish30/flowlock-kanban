import { DragDropProvider } from "@dnd-kit/react";
import { useProject } from "../context/projectContext";
import BoardColumns from "./BoardColumns";
export default function KanbanBoard() {
  const { columns, tasks, blockers } = useProject();
  return <><h2>Board</h2><DragDropProvider>
    <BoardColumns columns={columns} tasks={tasks} blockers={blockers} pending />
  </DragDropProvider></>;
}
