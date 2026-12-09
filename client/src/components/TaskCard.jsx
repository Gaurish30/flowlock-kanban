export default function TaskCard({ task, onDeleteTask }) {
  return <article><h3>{task.title}</h3><p>{task.description}</p><button type="button" onClick={() => onDeleteTask(task.id)}>Delete</button></article>;
}
