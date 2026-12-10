import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeColumns, normalizeTasks, tasksToEdges } from "../src/services/normalize.js";
import { projectTaskActions } from "../src/services/projectTasks.js";
import { getTaskBlockers } from "../src/utils/graphUtils.js";

const columns = normalizeColumns(
  ["To Do", "In Progress", "Under Review", "Finished"].map((title, index) => ({
    _id: String(index), title,
  }))
);

function row(id, columnId = "0", dependencies = [], fields = {}) {
  return { _id: id, title: id, columnId: { _id: columnId }, dependencies, ...fields };
}

function setup(rows = []) {
  const tasks = normalizeTasks(rows, columns);
  const signal = new AbortController().signal;
  const requests = [];
  let response;
  function handler(method) {
    return async (url, ...args) => {
      assert.equal(args.at(-1).signal, signal);
      requests.push([method, url, ...args.slice(0, -1)]);
      if (response instanceof Error) throw response;
      return { data: { task: response } };
    };
  }
  const api = { post: handler("post"), put: handler("put"), delete: handler("delete") };
  return {
    tasks,
    requests,
    respond(value) { response = value; },
    actions: projectTaskActions(api, "project", { columns, tasks }, signal),
  };
}

test("create sends the project and To Do column, then uses the server ID", async () => {
  const context = setup();
  const fields = { title: "Plan", description: "Details" };
  context.respond(row("server-id", "0", [], fields));
  const tasks = await context.actions.create(fields);
  assert.deepEqual(context.requests, [["post", "/tasks", { ...fields, projectId: "project", columnId: "0" }]]);
  assert.equal(tasks[0].id, "server-id");
  assert.equal(tasks[0].status, "todo");
  assert.deepEqual(context.tasks, []);
});

test("edit updates title and description only after success", async () => {
  const context = setup([row("a")]);
  const fields = { title: "Edited", description: "" };
  const failure = new Error("Request rejected");
  context.respond(failure);
  await assert.rejects(context.actions.edit("a", fields), failure);
  assert.equal(context.tasks[0].title, "a");

  context.respond(row("a", "0", [], fields));
  const tasks = await context.actions.edit("a", fields);
  assert.deepEqual(context.requests.at(-1), ["put", "/tasks/a", fields]);
  assert.equal(tasks[0].title, "Edited");
  assert.equal(tasks[0].description, "");
});

test("writes send persisted task versions and leave confirmed state intact on conflict", async () => {
  const context = setup([row("a", "0", [], { __v: 3 })]);
  context.respond(new Error("Task changed during this request. Reload and try again."));
  await assert.rejects(context.actions.edit("a", { title: "Stale" }), /Reload/);
  assert.deepEqual(context.requests, [["put", "/tasks/a", { title: "Stale", version: 3 }]]);
  assert.equal(context.tasks[0].version, 3);
  assert.equal(context.tasks[0].title, "a");
});

test("moves map all four statuses to project-specific column IDs", async () => {
  for (const [index, column] of columns.entries()) {
    const context = setup([row("a", index === 0 ? "1" : "0")]);
    context.respond(row("a", column.id));
    const tasks = await context.actions.move("a", column.status);
    assert.deepEqual(context.requests, [["put", "/tasks/a", { columnId: column.id }]]);
    assert.equal(tasks[0].status, column.status);
  }
});

test("locked forward moves and invalid reopening stop before the API", () => {
  const reviewed = setup([row("a", "2"), row("b", "0", ["a"])]);
  assert.throws(() => reviewed.actions.move("b", "done"), /blocking prerequisites/);
  assert.deepEqual(reviewed.requests, []);

  const progressed = setup([row("a", "3"), row("b", "1", ["a"])]);
  assert.throws(() => progressed.actions.move("a", "under-review"), /Cannot reopen/);
  assert.deepEqual(progressed.requests, []);
});

test("dependency edits send the target's full prerequisite array and refresh blockers", async () => {
  const adding = setup([row("a"), row("b", "3"), row("c", "0", ["b"])]);
  adding.respond(row("c", "0", [{ _id: "b" }, { _id: "a" }]));
  const connected = await adding.actions.addDependency({ source: "a", target: "c" });
  assert.deepEqual(adding.requests, [["put", "/tasks/c", { dependencies: ["b", "a"] }]]);
  assert.deepEqual(getTaskBlockers(connected, tasksToEdges(connected)).get("c"), ["a"]);

  const removing = setup([row("a"), row("c", "0", ["a"])]);
  removing.respond(row("c"));
  const disconnected = await removing.actions.removeDependency({ source: "a", target: "c" });
  assert.deepEqual(removing.requests, [["put", "/tasks/c", { dependencies: [] }]]);
  assert.deepEqual(getTaskBlockers(disconnected, tasksToEdges(disconnected)).get("c"), []);
});

test("duplicates, cycles, and new blockers on progressed tasks never reach the API", () => {
  const context = setup([row("a"), row("b", "0", ["a"]), row("c", "1")]);
  assert.throws(() => context.actions.addDependency({ source: "a", target: "b" }), /already exists/);
  assert.throws(() => context.actions.addDependency({ source: "b", target: "a" }), /circular dependency/);
  assert.throws(() => context.actions.addDependency({ source: "a", target: "c" }), /already progressed/);
  assert.deepEqual(context.requests, []);
});

test("delete removes incident dependencies only after the server confirms", async () => {
  const context = setup([row("a"), row("b", "0", ["a", "c"]), row("c")]);
  context.respond(new Error("Network failure"));
  await assert.rejects(context.actions.remove("a"), /Network failure/);
  assert.deepEqual(context.tasks[1].prerequisiteIds, ["a", "c"]);

  context.respond(undefined);
  const tasks = await context.actions.remove("a");
  assert.deepEqual(context.requests.at(-1), ["delete", "/tasks/a"]);
  assert.deepEqual(tasksToEdges(tasks), [{ id: "c-b", source: "c", target: "b" }]);
});
