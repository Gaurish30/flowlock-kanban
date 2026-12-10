# FlowLock Kanban

FlowLock is a university MERN project that combines a Kanban board with a directed dependency graph. A regular board shows where work stands. FlowLock also shows which tasks must finish first and prevents work from advancing when its prerequisites are incomplete.

## Live Deployments

- **CE1 – Original HTML, CSS & JavaScript:** https://flowlock-kanban.vercel.app/
- **CE2 – Backend API (Render):** https://flowlock-kanban-backend.onrender.com/
- **FE – React Frontend (Render):** https://flowlock-kanban.onrender.com/

**Live Application:** https://flowlock-kanban.onrender.com/

## Core features

- Register, sign in, restore a session within the browser tab, and sign out.
- Create and select projects. Project owners can delete their projects.
- Create, edit, move and delete tasks across To Do, In Progress, Under Review and Done.
- Connect prerequisite tasks in the graph and remove connections by double-clicking the edge.
- See blockers, progress counts and completion on the board. Board and graph use the same task data.
- Reject circular dependencies, invalid moves and cross-project access on the server.

## Stack and architecture

The Vite SPA in `FE/` uses JavaScript, JSX, React, React Router, Context API, Axios, Tailwind CSS, Lucide, dnd-kit, React Flow and Dagre. `CE2/` uses Node.js, Express, Mongoose, MongoDB, bcrypt and JWT. `CE1/` preserves the original HTML, CSS and JavaScript implementation for reference.

React Router mounts the protected workspace and project routes. AuthContext handles the session, and ProjectContext loads columns and tasks for the active project. Axios sends the Bearer token to Express. Controllers validate requests and authorize project access before reading or writing MongoDB. React normalizes confirmed responses, and derives edges and blockers from task prerequisite IDs. The graph code loads when the Graph tab is opened.

## Database

| Model | Main fields and relationships |
|---|---|
| User | Name, normalized unique email and bcrypt password hash. The hash is excluded from ordinary queries. |
| Project | Title, description, owner and member user references. The owner starts as a member. |
| Column | Project reference, title and order. Project creation seeds To Do, In Progress, Under Review and Finished. |
| Task | Project and column references, title, description, optional due date and assignee, priority, creator and prerequisite task IDs in `dependencies`. |
| Dependency | Historical schema for predecessor and successor records. The current API stores edges only in task prerequisite arrays. |

`Finished` maps to the React status `done`, shown as **Done**. MongoDB ObjectIds map to React string IDs. Writes use transactions on Atlas, a replica set or a sharded cluster. Graph-changing writes also update the same project document so conflicting transactions revalidate. The React client sends a task version on updates when available. Stale versions return HTTP 409.

## API

Requests with JSON bodies use `Content-Type: application/json`. Protected routes require `Authorization: Bearer <token>`.

| Method | Route | Access and body | Success |
|---|---|---|---|
| POST | `/api/auth/register` | Public. `name`, `email`, `password` | 201 message |
| POST | `/api/auth/login` | Public. `email`, `password` | 200 token, user and message |
| GET | `/api/protected-test` | Signed in | 200 user ID and message |
| GET | `/api/projects` | Signed in. Lists owned and member projects. | 200 project array |
| POST | `/api/projects` | Signed in. `title`, optional `description`. | 201 project and message |
| DELETE | `/api/projects/:projectId` | Project owner. Removes project tasks and columns. | 200 message |
| GET | `/api/columns/project/:projectId` | Owner or member | 200 ordered column array |
| GET | `/api/tasks/project/:projectId` | Owner or member | 200 task array |
| POST | `/api/tasks` | Owner or member. `projectId`, `columnId`, `title`. Optional `description`, `priority`, `dueDate`, `assignedTo`, `dependencies`. | 201 task and message |
| PUT | `/api/tasks/:taskId` | Owner or member. Changed fields such as `title`, `description`, `columnId` or `dependencies`. Optional `version` from task `__v`. | 200 updated task and message |
| DELETE | `/api/tasks/:taskId` | Owner or member. Removes references to the task in the project. | 200 message |

To add A → B, include A's ID in the full `dependencies` array in an update to B. Send an empty array to clear the last dependency. Task responses include populated columns, creator, assignee and dependency references. Errors return `{ error }`. Common statuses are 400 for invalid input or cycles, 401 or 403 for failed authentication, 404 for unavailable or unauthorized resources, and 409 for a locking or version conflict. The Postman collection provides an ordered workflow against test data.

## Run locally

Use Node.js 22.12+ and npm. From the repository root run `npm ci`. Copy `.env.example` to `CE2/.env` if a configuration file is needed. Keep existing credentials in place.

| Name | Location | Use |
|---|---|---|
| `MONGODB_URI` | Backend | Required. Authorized connection for a transaction-capable MongoDB deployment. |
| `JWT_SECRET` | Backend | Required. Used to sign and verify JWTs. |
| `JWT_EXPIRES_IN` | Backend | Optional. Defaults to `1h`. |
| `PORT` | Backend | Optional. Defaults to `3000`. |
| `CORS_ORIGINS` | Backend | Optional comma-separated frontend origins. Defaults to localhost and 127.0.0.1 on port 5173. |
| `VITE_API_URL` | `FE/.env.local` | Set to `http://localhost:3000/api` to test local backend changes. The frontend default is the hosted Render API. |

Start the local API from the repository root using `npm start`. In a second terminal run `cd FE`, `npm install`, and `npm run dev`. Open the URL printed by Vite. Restart Vite after changing its environment. Keep environment files and tokens out of Git.

## DFS, locking and layout

**DFS.** For a proposed A → B connection, the browser searches from B along outgoing edges. Reaching A means accepting the edge would complete a cycle. The server stores incoming prerequisite IDs and checks the equivalent path in reverse. Each traversal tracks visited nodes.

**Locking.** A task is blocked when any prerequisite is incomplete or itself blocked. Only Done satisfies a prerequisite. A locked task cannot move forward. Backward movement is allowed, except when reopening a completed task would block a dependent already past To Do. The API also rejects dependency changes that would block progressed tasks.

**Dagre.** The graph builds nodes from tasks and edges from prerequisite IDs. Dagre assigns top-to-bottom positions so prerequisite tasks are above their dependents. React Flow handles display, zoom, panning and connection events.

## Evaluation checks

- From the repository root, run `node --test CE2/tests/api.test.js CE2/tests/taskRules.test.js`. The HTTP test uses a local Express listener without connecting to MongoDB.
- To run the live suite in PowerShell, use `$env:FLOWLOCK_LIVE_TEST='1'` then `node --test CE2/tests/api.test.js`. It uses the existing MongoDB credentials with a new `flowlock_test_*` database name. It never drops a database. The suite removes its own projects through the API and leaves the isolated test accounts.
- From `FE/`, run `npm run lint`, `npm run build` and `node --test`.
- In the browser, register and log in, open two test projects, and verify task CRUD and counts across all columns. Create a chain in Graph, try a cycle, move a prerequisite through Under Review to Done, and confirm its dependent unlocks only at Done. Refresh both views, switch projects during loading, and verify logout redirects away from protected routes.
