import { useState } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import { Plus } from "lucide-react";
import { useProject } from "../context/projectContext";
import BoardColumns from "./BoardColumns";
import TaskForm from "./TaskForm";
import { ConfirmDialog, Modal } from "./Ui";

export default function KanbanBoard() {
  const { columns, tasks, blockers, pending, writeError, clearWriteError, runTaskAction } = useProject();
  const [dialog, setDialog] = useState(null);
  const done = tasks.filter((task) => task.status === "done").length;
  const completion = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const close = () => setDialog(null);

  function open(type, task) {
    clearWriteError();
    setDialog({ type, task });
  }

  function handleDragEnd(event) {
    if (event.canceled) return;
    const { source, target } = event.operation;
    if (source && target) runTaskAction("move", source.id, target.id);
  }

  async function save(fields) {
    const saved = dialog.task
      ? await runTaskAction("edit", dialog.task.id, fields)
      : await runTaskAction("create", fields);
    if (saved) close();
  }

  return (
    <>
      <div className="section-heading board-heading">
        <div>
          <h2 className="text-lg font-semibold">Board</h2>
          <div className="completion"><progress aria-label="Project completion" max={100} value={completion} /><span>{done} of {tasks.length} complete</span></div>
        </div>
        <button className="btn primary" type="button" disabled={pending} onClick={() => open("form")}><Plus size={17} /> New task</button>
      </div>
      <DragDropProvider onDragEnd={handleDragEnd}>
        <BoardColumns columns={columns} tasks={tasks} blockers={blockers} pending={pending} onEditTask={(task) => open("form", task)} onDeleteTask={(task) => open("delete", task)} />
      </DragDropProvider>
      {dialog?.type === "form" && (
        <Modal title={dialog.task ? "Edit task" : "New task"} onClose={close} busy={pending}>
          <TaskForm task={dialog.task} pending={pending} requestError={writeError} onSubmitTask={save} onCancel={close} />
        </Modal>
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog title="Delete task?" onClose={close} busy={pending} error={writeError}
          onConfirm={async () => { if (await runTaskAction("remove", dialog.task.id)) close(); }}>
          “{dialog.task.title}” and its dependency connections will be permanently deleted.
        </ConfirmDialog>
      )}
    </>
  );
}
