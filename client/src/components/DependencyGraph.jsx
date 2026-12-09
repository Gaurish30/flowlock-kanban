import { useMemo } from "react";
import dagre from "@dagrejs/dagre";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

const nodeWidth = 150;
const nodeHeight = 50;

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

    return {
      id,
      data: { label: blockers.get(id).length ? task.title + " (Locked)" : task.title },
      // Dagre returns centers. React Flow positions nodes by their top-left corner.
      position: { x: x - nodeWidth / 2, y: y - nodeHeight / 2 },
    };
  });
}

function DependencyGraph({
  tasks,
  edges,
  blockers,
  onAddDependency,
  onDeleteDependency,
}) {
  const nodes = useMemo(() => layoutNodes(tasks, edges, blockers), [tasks, edges, blockers]);

  return (
    <div>
      <h2>Dependency Graph</h2>
      <p>Connect tasks to create dependencies.</p>
      <p>Double-click an edge to remove it.</p>

      <div style={{ width: "100%", height: "500px" }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onConnect={onAddDependency}
          onEdgeDoubleClick={(event, edge) =>
            onDeleteDependency(edge.id)
          }
          defaultEdgeOptions={{
            markerEnd: {
              type: MarkerType.ArrowClosed,
            },
          }}
          nodesDraggable={false}
          nodesConnectable={true}
          deleteKeyCode={null}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
    </div>
  );
}

export default DependencyGraph;
