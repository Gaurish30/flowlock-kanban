import { normalizeTasks, tasksToEdges } from "./normalize.js";
import { findBlockedProgressedTask, getTaskBlockers, wouldCreateCycle } from "../utils/graphUtils.js";

export function projectTaskActions(api, projectId, { columns, tasks }, signal) {
  const options = { signal };

  function requireTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) throw new Error("This task is no longer in the project.");
    return task;
  }

  function savedTasks(raw, previousId) {
    const [saved] = normalizeTasks([raw], columns);
    if (previousId && saved.id !== previousId) {
      throw new Error("The API returned the wrong task. Reload the project.");
    }

    const nextTasks = previousId
      ? tasks.map((task) => task.id === previousId ? saved : task)
      : [...tasks, saved];
    tasksToEdges(nextTasks);
    return nextTasks;
  }

  async function update(id, fields) {
    const { version } = requireTask(id);
    const { data } = await api.put(`/tasks/${id}`, { ...fields, ...(version !== undefined && { version }) }, options);
    return savedTasks(data.task, id);
  }

  return {
    async create(fields) {
      const columnId = columns.find(({ status }) => status === "todo").id;
      const { data } = await api.post("/tasks", { ...fields, projectId, columnId }, options);
      return savedTasks(data.task);
    },

    edit(id, fields) {
      requireTask(id);
      return update(id, fields);
    },

    async remove(id) {
      requireTask(id);
      await api.delete(`/tasks/${id}`, options);
      // The API removes references to the deleted prerequisite in the same transaction.
      return tasks.filter((task) => task.id !== id).map((task) =>
        task.prerequisiteIds.includes(id)
          ? {
              ...task,
              prerequisiteIds: task.prerequisiteIds.filter((prerequisite) => prerequisite !== id),
              ...(task.version !== undefined && { version: task.version + 1 }),
            }
          : task
      );
    },

    move(id, status) {
      const task = requireTask(id);
      const nextColumn = columns.findIndex((column) => column.status === status);
      if (nextColumn === -1 || status === task.status) return null;

      const currentColumn = columns.findIndex((column) => column.status === task.status);
      const edges = tasksToEdges(tasks);
      if (nextColumn > currentColumn && getTaskBlockers(tasks, edges).get(id).length > 0) {
        throw new Error(`Complete the blocking prerequisites before moving "${task.title}" forward.`);
      }

      if (task.status === "done") {
        const proposed = tasks.map((item) => item.id === id ? { ...item, status } : item);
        const blocked = findBlockedProgressedTask(proposed, edges);
        if (blocked) throw new Error(`Cannot reopen "${task.title}" because it would block "${blocked.title}".`);
      }

      return update(id, { columnId: columns[nextColumn].id });
    },

    addDependency({ source, target }) {
      requireTask(source);
      const task = requireTask(target);
      if (task.prerequisiteIds.includes(source)) throw new Error("This dependency already exists.");

      const edges = tasksToEdges(tasks);
      if (wouldCreateCycle(edges, source, target)) {
        throw new Error("Cannot add dependency because it would create a circular dependency.");
      }
      const blocked = findBlockedProgressedTask(tasks, [...edges, { source, target }]);
      if (blocked) {
        throw new Error(`Cannot add dependency because it would block "${blocked.title}", which has already progressed.`);
      }

      return update(target, { dependencies: [...task.prerequisiteIds, source] });
    },

    removeDependency({ source, target }) {
      const task = requireTask(target);
      if (!task.prerequisiteIds.includes(source)) return null;
      return update(target, {
        dependencies: task.prerequisiteIds.filter((id) => id !== source),
      });
    },
  };
}
