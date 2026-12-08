import { Circle, CircleCheck, CircleDashed, CircleDot } from "lucide-react";

const statusDetails = {
  todo: { title: "To Do", icon: Circle },
  "in-progress": { title: "In Progress", icon: CircleDot },
  "under-review": { title: "Under Review", icon: CircleDashed },
  done: { title: "Done", icon: CircleCheck },
};

export default function TaskStatus({ status, label = true }) {
  const { title, icon: Icon } = statusDetails[status];
  return <span className={`task-status status-${status}`}><Icon size={15} aria-hidden="true" />{label ? title : null}</span>;
}
