# FlowLock Kanban

FlowLock Kanban is a university MERN project that combines a Kanban board with a directed task dependency graph. Phase 1 built the original HTML, CSS and vanilla JavaScript frontend in `frontend/`. Phase 2 added the Express REST API and MongoDB models in `backend/`. Phase 3 is the React migration in `client/` on the `react` branch.

## Technology stack

- Client: React, Vite, JavaScript, JSX, React Router, Context API, Axios, Tailwind CSS and Lucide React.
- Board and graph: dnd-kit (`@dnd-kit/react` and `@dnd-kit/helpers`), React Flow (`@xyflow/react`) and Dagre (`@dagrejs/dagre`).
- Server: Node.js, Express, MongoDB with Mongoose, REST APIs, CORS and JWT.

## React baseline

The board has To Do, In Progress, Under Review and Done columns, with reusable `KanbanBoard`, `KanbanColumn`, `TaskCard` and `TaskForm` components. The board keeps tasks and dependency edges in React state. The React Flow graph derives nodes from those tasks. Connecting task handles adds a directed edge, and double-clicking an edge removes it. Task deletion removes incident edges. The graph currently uses grid coordinates, and the React state resets on refresh.

## Development rules

- Work one stage at a time. Prioritize functionality and keep the implementation simple enough to explain in a university viva.
- Preserve the original frontend. Keep edits scoped to the current stage and avoid unrelated changes.
- Reuse the existing backend and graph algorithms where applicable. Use React Flow for visualization and interaction, with dependency validation and locking implemented in project logic.
- A dependency A → B means A must be completed before B can proceed. A dependent task unlocks only when all its prerequisites are complete.
- Keep credentials out of source, logs and reports.
- Obtain the user's permission before committing or pushing.
- After each implementation, explain the files changed and the important concepts demonstrated.

## Roadmap

1. Use Dagre to lay out the React Flow graph automatically.
2. Add DFS-based cycle detection when creating a dependency.
3. Lock and unlock tasks based on prerequisite completion.
4. Synchronize task status and lock information between the board and graph.
5. Integrate Axios with the existing Express REST API and MongoDB. Map React task statuses to the API's project columns and map dependency edges to task prerequisite IDs.
6. Introduce React Router with BrowserRouter, nested routes, route parameters and layouts.
7. Share application state through Context API and useContext.
8. Connect JWT authentication and add protected routes.
9. Apply Tailwind styling and Lucide icons.
10. Test the workflows and prepare the evaluation demonstration.

## Course coverage

Demonstrate an SPA, JSX, functional and reusable components, props, useState with multiple state variables, event handling, controlled forms, conditional rendering, lists and keys, useEffect and dependency arrays. Cover BrowserRouter, nested routes, route parameters, layouts, Context API, useContext, Axios, loading and error states, Tailwind CSS, authentication, CORS, JWT and MERN integration.

## Local checks

Run `npm run dev`, `npm run lint` and `npm run build` from `client/`. The root `npm start` entry point starts the Express API.
