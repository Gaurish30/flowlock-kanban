import { wouldCreateCycle } from "../utils/graphUtils.js";

export const boardColumns = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Under Review", status: "under-review" },
  { title: "Done", status: "done" },
];

function idOf(value) {
  const id = typeof value === "string" ? value : value?._id;
  if (typeof id !== "string" || !id) throw new Error("The API returned a missing record ID.");
  return id;
}

export function normalizeProject(project) {
  return {
    id: idOf(project),
    title: project.title,
    description: project.description ?? "",
    ownerId: idOf(project.owner),
  };
}

export function normalizeColumns(rows) {
  const columns = boardColumns.map(({ title, status }) => {
    const storedTitle = status === "done" ? "Finished" : title;
    const matches = rows.filter((column) => column.title === storedTitle);
    if (matches.length !== 1) throw new Error(`Expected one "${storedTitle}" column.`);
    return { id: idOf(matches[0]), title, status };
  });
  if (new Set(columns.map(({ id }) => id)).size !== columns.length) {
    throw new Error("The API returned duplicate column IDs.");
  }
  return columns;
}

export function normalizeTasks(rows, columns) {
  const statuses = new Map(columns.map(({ id, status }) => [id, status]));
  return rows.map((task) => {
    const status = statuses.get(idOf(task.columnId));
    if (!status) throw new Error("A task refers to an unknown column.");
    if (typeof task.title !== "string" || !Array.isArray(task.dependencies)) {
      throw new Error("The API returned an invalid task.");
    }
    return {
      id: idOf(task),
      title: task.title,
      description: task.description ?? "",
      status,
      ...(Number.isSafeInteger(task.__v) && { version: task.__v }),
      prerequisiteIds: [...new Set(task.dependencies.map(idOf))],
    };
  });
}

export function tasksToEdges(tasks) {
  const taskIds = new Set(tasks.map(({ id }) => id));
  if (taskIds.size !== tasks.length) throw new Error("The API returned duplicate task IDs.");

  const edges = [];
  for (const { id: target, prerequisiteIds } of tasks) {
    for (const source of prerequisiteIds) {
      if (!taskIds.has(source)) throw new Error("A prerequisite is missing from this project.");
      if (wouldCreateCycle(edges, source, target)) throw new Error("This project contains a circular dependency.");
      edges.push({ id: `${source}-${target}`, source, target });
    }
  }
  return edges;
}
