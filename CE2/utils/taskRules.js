const { apiError } = require('./api');

const columns = ['To Do', 'In Progress', 'Under Review', 'Finished'];

function validateTaskChange(tasks, columnTitles, proposed, previous) {
  const byId = new Map(tasks.map((task) => [String(task._id), task]));
  const taskId = String(proposed._id);
  byId.set(taskId, proposed);

  const stack = [...proposed.dependencies];
  const visited = new Set();
  while (stack.length) {
    const id = String(stack.pop());
    if (id === taskId) throw apiError(400, 'Circular dependency detected.');
    if (visited.has(id)) continue;
    visited.add(id);
    const task = byId.get(id);
    if (task) stack.push(...task.dependencies);
  }

  const rank = (task) => columns.indexOf(columnTitles.get(String(task.columnId)));
  if (rank(proposed) === -1 || (previous && rank(previous) === -1)) {
    throw apiError(400, 'Task must belong to a standard Kanban column.');
  }

  const blocked = new Map();
  function isBlocked(id) {
    if (blocked.has(id)) return blocked.get(id);
    // An unfinished, missing or cyclic prerequisite cannot satisfy the chain.
    blocked.set(id, true);
    const task = byId.get(id);
    const result = !task || task.dependencies.some((dependency) => {
      const prerequisite = byId.get(String(dependency));
      return !prerequisite || rank(prerequisite) !== 3 || isBlocked(String(dependency));
    });
    blocked.set(id, result);
    return result;
  }

  if (rank(proposed) > (previous ? rank(previous) : 0) && isBlocked(taskId)) {
    throw apiError(409, 'Complete the blocking prerequisites before moving this task forward.');
  }

  const dependenciesChanged = !previous ||
    String(previous.dependencies) !== String(proposed.dependencies);
  const reopened = previous && rank(previous) === 3 && rank(proposed) !== 3;
  if (dependenciesChanged || reopened) {
    for (const [id, task] of byId) {
      if (rank(task) > 0 && isBlocked(id)) {
        throw apiError(409, 'This change would block a task that has already progressed.');
      }
    }
  }
}

module.exports = { validateTaskChange };
