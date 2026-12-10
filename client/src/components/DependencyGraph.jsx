import { useMemo } from "react";
import dagre from "@dagrejs/dagre";
import { GitFork, Lock, Unlock } from "lucide-react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  Handle,
  Position,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";
import TaskStatus from "./TaskStatus";
import { EmptyState } from "./Ui";

const nodeWidth = 200;
const nodeHeight = 96;

function TaskNode({ data, isConnectable }) {
  const StateIcon = data.locked ? Lock : Unlock;
  return (
    <div className={`graph-task status-${data.status}`}>
      <Handle type="target" position={Position.Top} isConnectable={isConnectable} />
      <TaskStatus status={data.status} />
      <strong className="truncate" title={data.title}>{data.title}</strong>
      <span className={`graph-lock ${data.locked ? "is-locked" : ""}`}><StateIcon size={12} />{data.locked ? "Locked" : "Unlocked"}</span>
      <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} />
    </div>
  );
}

const nodeTypes = { task: TaskNode };

function layoutNodes(tasks, edges, blockers) {
  if (tasks.length === 0) return [];

  const graph = new dagre.graphlib.Graph()
    .setGraph({ rankdir: "TB" })
    .setDefaultEdgeLabel(() => ({}));

  for (const task of tasks) {
    graph.setNode(String(task.id), { width: nodeWidth, height: nodeHeight });
  }

  for (const { source, target } of edges) {
    if (graph.hasNode(source) && graph.hasNode(target)) {
      graph.setEdge(source, target);
    }
  }

  dagre.layout(graph);

  return tasks.map((task) => {
    const id = String(task.id);
    const { x, y } = graph.node(id);
    const locked = blockers.get(id).length > 0;

    return {
      id,
      type: "task",
      data: { title: task.title, status: task.status, locked },
      // Dagre returns centers. React Flow positions nodes by their top-left corner.
      position: { x: x - nodeWidth / 2, y: y - nodeHeight / 2 },
    };
  });
}

function DependencyGraph({
  tasks,
  edges,
  blockers,
  pending,
  onAddDependency,
  onDeleteDependency,
}) {
  const nodes = useMemo(
    () => layoutNodes(tasks, edges, blockers),
    [tasks, edges, blockers]
  );

  return (
    <div>
      <div className="section-heading board-heading">
        <div><h2 className="text-lg font-semibold">Dependency graph</h2><p className="text-sm text-muted">Connect a prerequisite to its dependent. Double-click an edge to remove it.</p></div>
        <span className="text-sm text-muted">{nodes.length} tasks · {edges.length} dependencies</span>
      </div>
      {nodes.length === 0 ? (
        <EmptyState icon={GitFork} title="No tasks to connect"><p>Create tasks on the board to build your dependency graph.</p></EmptyState>
      ) : (

      <div className="graph-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          colorMode="dark"
          onConnect={pending ? undefined : onAddDependency}
          onEdgeDoubleClick={pending ? undefined : (_event, edge) => onDeleteDependency(edge)}
          defaultEdgeOptions={{
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: "#a5a9ff",
            },
            style: { stroke: "#a5a9ff", strokeWidth: 1.8 },
          }}
          nodesDraggable={false}
          nodesConnectable={!pending}
          deleteKeyCode={null}
          fitView
        >
          <Background color="#393b46" gap={20} size={1} />
          <Controls />
          <MiniMap nodeColor="#8588e8" maskColor="rgba(16,17,20,.68)" pannable zoomable />
        </ReactFlow>
      </div>
      )}
    </div>
  );
}

export default DependencyGraph;
