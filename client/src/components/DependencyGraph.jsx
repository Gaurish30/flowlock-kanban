import { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

function layoutNodes(tasks) {
  return tasks.map((task, index) => ({
    id: String(task.id),
    data: { label: task.title },
    position: { x: (index % 4) * 200, y: Math.floor(index / 4) * 100 },
  }));
}

function DependencyGraph({
  tasks,
  edges,
  onAddDependency,
}) {
  const nodes = useMemo(() => layoutNodes(tasks), [tasks]);

  return (
    <div>
      <h2>Dependency Graph</h2>
      <p>Connect tasks to create dependencies.</p>

      <div style={{ width: "100%", height: "500px" }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onConnect={onAddDependency}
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
