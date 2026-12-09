export function wouldCreateCycle(edges, source, target) {
  if (source === target) return true;

  const adjacency = new Map();
  for (const edge of edges) {
    if (!adjacency.has(edge.source)) {
      adjacency.set(edge.source, []);
    }
    adjacency.get(edge.source).push(edge.target);
  }

  // Adding source → target closes a cycle if target already reaches source.
  const stack = [target];
  const visited = new Set();

  while (stack.length > 0) {
    const task = stack.pop();
    if (task === source) return true;
    if (visited.has(task)) continue;

    visited.add(task);
    for (const nextTask of adjacency.get(task) ?? []) {
      stack.push(nextTask);
    }
  }

  return false;
}

export function getTaskBlockers(tasks, edges) {
  const tasksById = new Map(tasks.map((task) => [String(task.id), task]));
  const prerequisites = new Map();

  for (const { source, target } of edges) {
    if (!prerequisites.has(target)) prerequisites.set(target, []);
    prerequisites.get(target).push(source);
  }

  const blockers = new Map();

  // Dependency creation ensures the graph is acyclic.
  function findBlockers(taskId) {
    if (!blockers.has(taskId)) {
      const blockingIds = (prerequisites.get(taskId) ?? []).filter(
        (id) => tasksById.get(id)?.status !== "done" || findBlockers(id).length > 0
      );
      blockers.set(taskId, blockingIds);
    }
    return blockers.get(taskId);
  }

  for (const id of tasksById.keys()) findBlockers(id);
  return blockers;
}

export function findBlockedProgressedTask(tasks, edges) {
  const blockers = getTaskBlockers(tasks, edges);
  return tasks.find(
    (task) => task.status !== "todo" && blockers.get(String(task.id)).length > 0
  );
}
