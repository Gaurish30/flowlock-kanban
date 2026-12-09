export const previewUser = {
  id: "preview-user",
  name: "Morgan Lee",
  email: "morgan@example.test",
};

export function createPreviewClient() {
  const projects = new Map();
  let nextId = 0;

  function addProject({ title, description }, id = `project-${++nextId}`) {
    const project = { _id: id, title, description, owner: { _id: previewUser.id } };
    const columns = ["To Do", "In Progress", "Under Review", "Finished"].map(
      (title, index) => ({ _id: `${id}-${index}`, title })
    );
    projects.set(id, { project, columns, tasks: new Map() });
    return project;
  }

  function seed(id, project, rows) {
    addProject(project, id);
    const { columns, tasks } = projects.get(id);
    for (const [key, title, description, column, dependencies = []] of rows) {
      const _id = `${id}-${key}`;
      tasks.set(_id, {
        _id, title, description, columnId: columns[column]._id,
        dependencies: dependencies.map((prerequisite) => `${id}-${prerequisite}`),
      });
    }
  }

  seed("launch", {
    title: "Campus Open Day",
    description: "Plan the visitor experience, volunteer schedule, and event communications.",
  }, [
    ["brief", "Approve event brief", "Confirm the audience, schedule, and venue.", 3],
    ["venue", "Book the main hall", "Reserve the main hall and two overflow rooms.", 3, ["brief"]],
    ["volunteers", "Confirm volunteer roster", "Assign hosts to the welcome desk and campus tours.", 1, ["brief"]],
    ["map", "Review wayfinding map", "Check accessible routes and room locations.", 2, ["venue"]],
    ["print", "Print directional signs", "Send the final map and sign artwork to the print desk.", 0, ["map"]],
    ["welcome", "Pack welcome kits", "Prepare name tags and printed schedules for check-in.", 0],
    ["rehearsal", "Run event rehearsal", "Walk through arrival, tours, and accessibility support.", 0, ["volunteers", "print"]],
  ]);

  seed("exhibit", {
    title: "Design Student Showcase",
    description: "Organize submissions and prepare the end-of-term exhibit.",
  }, [
    ["call", "Publish submission guidelines", "Share judging criteria and file formats.", 3],
    ["select", "Shortlist submissions", "Review the submissions with the studio leads.", 1, ["call"]],
    ["labels", "Prepare exhibit labels", "Draft labels for the selected projects.", 0, ["select"]],
  ]);

  function findProject(id) {
    const project = projects.get(id);
    if (!project) throw new Error("This preview project no longer exists.");
    return project;
  }

  function findTask(id) {
    for (const project of projects.values()) {
      if (project.tasks.has(id)) return project;
    }
    throw new Error("This preview task no longer exists.");
  }

  const response = (data) => ({ data: structuredClone(data) });

  return {
    async get(path) {
      if (path === "/projects") {
        return response([...projects.values()].map(({ project }) => project).reverse());
      }

      const match = /^\/(columns|tasks)\/project\/([^/]+)$/.exec(path);
      if (!match) throw new Error("Unsupported preview request.");
      const [, resource, id] = match;
      const { columns, tasks } = findProject(id);
      return response(resource === "columns" ? columns : [...tasks.values()]);
    },

    async post(path, fields) {
      if (path === "/projects") return response({ project: addProject(fields) });
      if (path !== "/tasks") throw new Error("Unsupported preview request.");
      const { tasks } = findProject(fields.projectId);
      const task = { ...fields, _id: `task-${++nextId}`, dependencies: [] };
      tasks.set(task._id, task);
      return response({ task });
    },

    async put(path, fields) {
      if (!path.startsWith("/tasks/")) throw new Error("Unsupported preview request.");
      const id = path.slice("/tasks/".length);
      const { tasks } = findTask(id);
      const task = { ...tasks.get(id), ...fields };
      tasks.set(id, task);
      return response({ task });
    },

    async delete(path) {
      if (path.startsWith("/projects/")) {
        projects.delete(path.slice("/projects/".length));
        return;
      }
      if (!path.startsWith("/tasks/")) throw new Error("Unsupported preview request.");
      const id = path.slice("/tasks/".length);
      const { tasks } = findTask(id);
      tasks.delete(id);
      for (const task of tasks.values()) {
        task.dependencies = task.dependencies.filter((prerequisite) => prerequisite !== id);
      }
    },
  };
}
