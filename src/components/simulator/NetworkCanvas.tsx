"use client";

import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Panel,
  ReactFlow,
  useNodesState,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { DeviceNode, type DeviceNodeType, type NodeHighlight } from "@/components/simulator/DeviceNode";
import { PacketEdge, type PacketEdgeType } from "@/components/simulator/PacketEdge";
import type { Topology } from "@/lib/simulator/types";
import type { ActiveEdge } from "@/lib/simulator/playback";

const nodeTypes = { device: DeviceNode };
const edgeTypes = { packet: PacketEdge };

const X_GAP = 300;
const Y_GAP = 180;

/** Lay the topology out left→right with a breadth-first depth column. */
function buildLayoutNodes(topology: Topology): DeviceNodeType[] {
  const { devices, links } = topology;
  if (devices.length === 0) return [];

  const neighbors = new Map<string, string[]>();
  const add = (a: string, b: string) => {
    const list = neighbors.get(a);
    if (list) list.push(b);
    else neighbors.set(a, [b]);
  };
  for (const link of links) {
    add(link.source, link.target);
    add(link.target, link.source);
  }

  const root =
    devices.find((d) => d.kind === "pc") ?? devices[0];
  const depth = new Map<string, number>([[root.id, 0]]);
  const queue = [root.id];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const next of neighbors.get(current) ?? []) {
      if (depth.has(next)) continue;
      depth.set(next, (depth.get(current) as number) + 1);
      queue.push(next);
    }
  }

  const maxDepth = Math.max(0, ...depth.values());
  const columns = new Map<number, typeof devices>();
  for (const device of devices) {
    const d = depth.get(device.id) ?? maxDepth + 1;
    const column = columns.get(d);
    if (column) column.push(device);
    else columns.set(d, [device]);
  }

  return devices.map((device) => {
    const d = depth.get(device.id) ?? maxDepth + 1;
    const column = columns.get(d) ?? [device];
    const index = column.findIndex((x) => x.id === device.id);
    return {
      id: device.id,
      type: "device",
      position: {
        x: d * X_GAP,
        y: (index - (column.length - 1) / 2) * Y_GAP,
      },
      data: { device, highlight: null },
      draggable: false,
    };
  });
}

export interface NetworkCanvasProps {
  topology: Topology;
  /** Reserved for Phase 3 — lets learners drag devices around. */
  editable?: boolean;
  /** Cables that glow for the current step. */
  activeEdges: ActiveEdge[];
  senderId?: string;
  receiverId?: string;
  drop: boolean;
  /** Step number — restarts the packet dot animation. */
  animKey: number;
  durationSec: number;
}

/**
 * Renders a Topology into React Flow: fit-view, zoom/pan controls, read-only
 * by default. Device highlight + packet animation come from the props above.
 */
export function NetworkCanvas({
  topology,
  editable = false,
  activeEdges,
  senderId,
  receiverId,
  drop,
  animKey,
  durationSec,
}: NetworkCanvasProps) {
  const initialNodes = useMemo(() => buildLayoutNodes(topology), [topology]);
  const [nodes, , onNodesChange] = useNodesState<DeviceNodeType>(initialNodes);

  const activeMap = useMemo(
    () => new Map(activeEdges.map((a) => [a.linkId, a])),
    [activeEdges]
  );

  const edges = useMemo<Edge[]>(() => {
    const list: PacketEdgeType[] = topology.links.map((link) => {
      const active = activeMap.get(link.id);
      return {
        id: link.id,
        source: link.source,
        target: link.target,
        type: "packet",
        deletable: false,
        data: {
          active: !!active,
          reversed: active?.reversed ?? false,
          animKey,
          durationSec,
        },
      };
    });
    return list;
  }, [topology, activeMap, animKey, durationSec]);

  const visibleNodes = useMemo(() => {
    return nodes.map((node) => {
      const device = node.data.device;
      let highlight: NodeHighlight = null;
      if (node.id === senderId) highlight = drop ? "drop" : "send";
      if (node.id === receiverId) highlight = drop ? "drop" : "recv";
      return {
        ...node,
        data: { device, highlight },
      };
    });
  }, [nodes, senderId, receiverId, drop]);

  return (
    <div className="h-[360px] w-full overflow-hidden rounded-xl border bg-background sm:h-[440px] lg:h-[520px]">
      <ReactFlow
        nodes={visibleNodes}
        edges={edges}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.25, maxZoom: 1.15 }}
        minZoom={0.15}
        maxZoom={2}
        nodesDraggable={editable}
        nodesConnectable={editable}
        elementsSelectable={editable}
        edgesFocusable={false}
        nodesFocusable={false}
        edgesReconnectable={false}
        preventScrolling
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.5}
          color="#64748b"
        />
        <Controls showInteractive={false} position="bottom-right" />
        <Panel position="top-left">
          <div className="flex items-center gap-3 rounded-lg border bg-card/90 px-3 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-blue-500" /> Computer
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-amber-500" /> Switch
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-emerald-500" /> Router
            </span>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
