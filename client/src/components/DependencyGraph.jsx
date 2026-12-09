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
}) {
  const nodes = useMemo(() => layoutNodes(tasks), [tasks]);

  return (
    <div>
      <h2>Dependency Graph</h2>

      <div style={{ width: "100%", height: "500px" }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          defaultEdgeOptions={{
            markerEnd: {
              type: MarkerType.ArrowClosed,
            },
          }}
          nodesDraggable={false}
          nodesConnectable={false}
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
