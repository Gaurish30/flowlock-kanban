# FlowLock Kanban

FlowLock Kanban is a university MERN project that combines a Kanban board with a directed task dependency graph. Phase 1 built the original HTML, CSS and vanilla JavaScript frontend in `frontend/`. Phase 2 added the Express REST API and MongoDB models in `backend/`. Phase 3 is the React migration in `client/` on the `react` branch.

## Technology stack

- Client: React, Vite, JavaScript, JSX, React Router, Context API, Axios, Tailwind CSS and Lucide React.
- Board and graph: dnd-kit (`@dnd-kit/react` and `@dnd-kit/helpers`), React Flow (`@xyflow/react`) and Dagre (`@dagrejs/dagre`).
- Server: Node.js, Express, MongoDB with Mongoose, REST APIs, CORS and JWT.

## Version 1.0 implementation

React Router serves registration, login, project selection, and protected board and graph routes. AuthContext owns the JWT session and ProjectContext owns the selected project's persisted task list. The board maps project column IDs to four statuses and renders counts, completion, blockers and drag-and-drop. React Flow renders edges derived from prerequisite IDs and Dagre handles layout. Express authorizes project access, enforces DFS and dependency locking, and commits graph changes transactionally. The original frontend remains in frontend/ for reference.

## Development rules

- Work one stage at a time. Prioritize functionality and keep the implementation simple enough to explain in a university viva.
- Preserve the original frontend. Keep edits scoped to the current stage and avoid unrelated changes.
- Reuse the existing backend and graph algorithms where applicable. Use React Flow for visualization and interaction, with dependency validation and locking implemented in project logic.
- A dependency A → B means A must be completed before B can proceed. A dependent task unlocks only when all its prerequisites are complete.
- Keep credentials out of source, logs and reports.
- Obtain the user's permission before committing or pushing.
- After each implementation, explain the files changed and the important concepts demonstrated.

## UI design

Use the FLOWLOCK neo-brutalist identity across protected and public routes. Use a warm paper background, yellow primary actions, status-colored surfaces, and red lock indicators. Keep typography bold, borders 2–3 px, corners square, and shadows hard and offset. Centralize design tokens in `client/src/index.css`. Preserve keyboard access, responsive layouts, and existing interactions when styling components.

## Evaluation and optional follow-up

Run the documented automated and isolated MongoDB checks and perform a browser walkthrough before declaring Version 1.0 ready. Optional follow-up after evaluation includes profiling production dependencies and expanding browser automation.

## Course coverage

Demonstrate an SPA, JSX, functional and reusable components, props, useState with multiple state variables, event handling, controlled forms, conditional rendering, lists and keys, useEffect and dependency arrays. Cover BrowserRouter, nested routes, route parameters, layouts, Context API, useContext, Axios, loading and error states, Tailwind CSS, authentication, CORS, JWT and MERN integration.

## Local checks

Run `npm run dev`, `npm run lint` and `npm run build` from `client/`. The root `npm start` entry point starts the Express API.
