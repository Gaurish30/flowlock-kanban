import { useState } from "react";
import { Feedback } from "./Ui";

export default function TaskForm({ task, pending, requestError, onSubmitTask, onCancel }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    if (!title.trim()) {
      setError("Enter a task title.");
      return;
    }
    setError("");
    onSubmitTask({ title: title.trim(), description: description.trim() });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset className="form-stack" disabled={pending}>
        <label>Title<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
        <label>Description<textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
        {(error || requestError) && <Feedback tone="error">{error || requestError}</Feedback>}
        <div className="dialog-actions">
          <button className="btn" type="button" onClick={onCancel}>Cancel</button>
          <button className="btn primary" type="submit">{pending ? "Saving…" : task ? "Save task" : "Create task"}</button>
        </div>
      </fieldset>
    </form>
  );
}
