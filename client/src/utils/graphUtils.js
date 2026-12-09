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
