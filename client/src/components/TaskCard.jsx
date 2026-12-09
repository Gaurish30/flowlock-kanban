export default function TaskCard({ task }) {
  return <article><h3>{task.title}</h3><p>{task.description}</p></article>;
}
