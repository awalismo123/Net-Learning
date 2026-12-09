"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Panel,
  ReactFlow,
  useNodesState,
  type Connection,
  type NodeChange,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Monitor,
  RotateCcw,
  Router as RouterIcon,
  Trash2,
  Waypoints,
} from "lucide-react";

import {
  DeviceNode,
  type DeviceNodeType,
  type NodeHighlight,
} from "@/components/simulator/DeviceNode";
import { PacketEdge, type PacketEdgeType } from "@/components/simulator/PacketEdge";
import type { Device, DeviceKind, Topology } from "@/lib/simulator/types";
import type { ActiveEdge } from "@/lib/simulator/playback";
import { cn } from "@/lib/utils";

const nodeTypes = { device: DeviceNode };
const edgeTypes = { packet: PacketEdge };

const X_GAP = 300;
const Y_GAP = 180;

/** Locally-administered random MAC: 02:xx:xx:xx:xx:xx */
function randomMac(): string {
  const byte = () =>
    Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, "0");
  return `02:${byte()}:${byte()}:${byte()}:${byte()}:${byte()}`;
}

function uniqueId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/** Friendly default names: PC-A, PC-B, Switch 1, Router 1… */
function makeDevice(kind: DeviceKind, existing: Device[]): Device {
  const mac = randomMac();
  if (kind === "pc") {
    const count = existing.filter((d) => d.kind === "pc").length;
    const letter = String.fromCharCode(65 + (count % 26));
    return { id: uniqueId("pc"), kind, name: `PC-${letter}`, mac };
  }
  if (kind === "switch") {
    const count = existing.filter((d) => d.kind === "switch").length;
    return { id: uniqueId("switch"), kind, name: `Switch ${count + 1}`, mac };
  }
  const count = existing.filter((d) => d.kind === "router").length;
  return { id: uniqueId("router"), kind, name: `Router ${count + 1}`, mac };
}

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

const TOOLBOX: {
  kind: DeviceKind;
  label: string;
  icon: typeof Monitor;
  iconClass: string;
}[] = [
  {
    kind: "pc",
    label: "Computer",
    icon: Monitor,
    iconClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    kind: "switch",
    label: "Switch",
    icon: Waypoints,
    iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    kind: "router",
    label: "Router",
    icon: RouterIcon,
    iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
];

export interface NetworkCanvasProps {
  topology: Topology;
  /** Phase 3A — true turns the canvas into the interactive sandbox. */
  editable?: boolean;
  /** Sandbox edits: add/remove devices and cables. */
  onTopologyChange?: (next: Topology) => void;
  /** Sandbox: restore the lab's original starting topology. */
  onResetTopology?: () => void;
  /** Sandbox: clicking a device opens its configuration sheet. */
  onNodeClick?: (device: Device) => void;
  /** Cables that glow for the current step. */
  activeEdges: ActiveEdge[];
  senderId?: string;
  receiverId?: string;
  drop: boolean;
  /** Step number — restarts the packet dot animation. */
  animKey: number;
  durationSec: number;
}

type RemoveNodeChange = Extract<NodeChange<DeviceNodeType>, { type: "remove" }>;

/**
 * Renders a Topology into React Flow: fit-view, zoom/pan controls, read-only
 * by default. With `editable` the sandbox turns on: drag devices from the
 * toolbox, drag cables between handles, click a device to configure it,
 * select + Delete/Backspace (or the ✕ button) to remove, and Clear Canvas.
 */
export function NetworkCanvas({
  topology,
  editable = false,
  onTopologyChange,
  onResetTopology,
  onNodeClick,
  activeEdges,
  senderId,
  receiverId,
  drop,
  animKey,
  durationSec,
}: NetworkCanvasProps) {
  const layoutNodes = useMemo(() => buildLayoutNodes(topology), [topology]);
  const [nodes, setNodes, onNodesChangeRaw] = useNodesState<DeviceNodeType>(
    layoutNodes
  );

  const rfRef = useRef<ReactFlowInstance<DeviceNodeType, PacketEdgeType> | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const dragKindRef = useRef<DeviceKind | null>(null);

  const requestDelete = useCallback(
    (deviceId: string) => {
      if (!editable || !onTopologyChange) return;
      onTopologyChange({
        ...topology,
        devices: topology.devices.filter((d) => d.id !== deviceId),
        links: topology.links.filter(
          (l) => l.source !== deviceId && l.target !== deviceId
        ),
      });
    },
    [editable, onTopologyChange, topology]
  );

  // ---- Keep RF nodes in sync with the Topology (source of truth) ----
  // Render-phase adjustment (React's documented "adjust state when props
  // change" pattern): devices added/removed/renamed flow in; positions kept.
  const [lastTopology, setLastTopology] = useState(topology);
  if (lastTopology !== topology) {
    setLastTopology(topology);
    const layoutById = new Map(layoutNodes.map((n) => [n.id, n]));
    setNodes((prev) => {
      const deviceIds = new Set(topology.devices.map((d) => d.id));
      const kept = prev.filter((n) => deviceIds.has(n.id));
      const seen = new Set(kept.map((n) => n.id));
      const added: DeviceNodeType[] = [];
      for (const device of topology.devices) {
        if (seen.has(device.id)) continue;
        const laid = layoutById.get(device.id);
        added.push({
          id: device.id,
          type: "device",
          position: laid?.position ?? { x: 0, y: 0 },
          data: {
            device,
            highlight: null,
            editable,
            onRequestDelete: requestDelete,
          },
          draggable: editable,
        });
      }
      return [
        ...kept.map((n) => ({
          ...n,
          data: {
            ...n.data,
            device:
              topology.devices.find((d) => d.id === n.id) ?? n.data.device,
            editable,
            onRequestDelete: requestDelete,
          },
        })),
        ...added,
      ];
    });
  }

  // ---- Topology mutations from RF interactions ----
  const handleNodesChange: OnNodesChange<DeviceNodeType> = useCallback(
    (changes) => {
      onNodesChangeRaw(changes);
      const removed = changes
        .filter(
          (c): c is RemoveNodeChange => c.type === "remove"
        )
        .map((c) => c.id);
      if (removed.length > 0 && editable && onTopologyChange) {
        const gone = new Set(removed);
        onTopologyChange({
          ...topology,
          devices: topology.devices.filter((d) => !gone.has(d.id)),
          links: topology.links.filter(
            (l) => !gone.has(l.source) && !gone.has(l.target)
          ),
        });
      }
    },
    [onNodesChangeRaw, editable, onTopologyChange, topology]
  );

  // Edge selection lives here because edges are derived from the topology
  // (which has no `selected` field) — RF reports it via onEdgesChange.
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);

  const handleEdgesChange: OnEdgesChange<PacketEdgeType> = useCallback(
    (changes) => {
      const removed = changes
        .filter((c) => c.type === "remove")
        .map((c) => c.id);
      if (removed.length > 0 && editable && onTopologyChange) {
        const gone = new Set(removed);
        setSelectedEdgeIds((ids) => ids.filter((id) => !gone.has(id)));
        onTopologyChange({
          ...topology,
          links: topology.links.filter((l) => !gone.has(l.id)),
        });
      }
      const selects = changes.filter((c) => c.type === "select");
      if (selects.length > 0) {
        setSelectedEdgeIds((ids) => {
          let next = ids;
          for (const change of selects) {
            if (change.type !== "select") continue;
            next = change.selected
              ? next.includes(change.id)
                ? next
                : [...next, change.id]
              : next.filter((id) => id !== change.id);
          }
          return next;
        });
      }
    },
    [editable, onTopologyChange, topology]
  );

  const handleConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (!editable || !onTopologyChange) return;
      const { source, target } = connection;
      if (!source || !target || source === target) return;
      const exists = topology.links.some(
        (l) =>
          (l.source === source && l.target === target) ||
          (l.source === target && l.target === source)
      );
      if (exists) return;
      onTopologyChange({
        ...topology,
        links: [...topology.links, { id: uniqueId("link"), source, target }],
      });
    },
    [editable, onTopologyChange, topology]
  );

  const handleNodeClick = useCallback(
    (_event: ReactMouseEvent, node: DeviceNodeType) => {
      if (editable) onNodeClick?.(node.data.device);
    },
    [editable, onNodeClick]
  );

  // ---- Device toolbox: pointer-drag onto the canvas (click = center) ----
  const [dragKind, setDragKind] = useState<{
    kind: DeviceKind;
    x: number;
    y: number;
  } | null>(null);
  const dragging = dragKind !== null;

  const commitAdd = useCallback(
    (kind: DeviceKind, clientX: number, clientY: number) => {
      if (!onTopologyChange) return;
      const rect = containerRef.current?.getBoundingClientRect();
      const inside =
        rect &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      const target = inside
        ? { x: clientX, y: clientY }
        : rect
          ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
          : null;
      if (!target || !rfRef.current) return;
      let position = rfRef.current.screenToFlowPosition(target);
      // Never stack devices on top of each other: nudge the drop until it
      // clears every existing card (fitView refits afterwards anyway).
      for (let i = 0; i < 40; i++) {
        const clash = nodes.some(
          (n) =>
            Math.abs(n.position.x - position.x) < 230 &&
            Math.abs(n.position.y - position.y) < 140
        );
        if (!clash) break;
        position = { x: position.x + 245, y: position.y + 45 };
      }
      const device = makeDevice(kind, topology.devices);
      // Add the node straight to RF state so it lands exactly where the
      // learner dropped it — then the topology change keeps them in sync.
      setNodes((prev) => [
        ...prev,
        {
          id: device.id,
          type: "device",
          position,
          data: {
            device,
            highlight: null,
            editable,
            onRequestDelete: requestDelete,
          },
          draggable: editable,
        },
      ]);
      onTopologyChange({
        ...topology,
        devices: [...topology.devices, device],
      });
    },
    [onTopologyChange, topology, setNodes, editable, requestDelete, nodes]
  );

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      setDragKind((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : d));
    };
    const up = (e: PointerEvent) => {
      const kind = dragKindRef.current;
      dragKindRef.current = null;
      setDragKind(null);
      if (kind) commitAdd(kind, e.clientX, e.clientY);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging, commitAdd]);

  const startDrag = useCallback(
    (kind: DeviceKind, x: number, y: number) => {
      dragKindRef.current = kind;
      setDragKind({ kind, x, y });
    },
    []
  );

  const clearCanvas = useCallback(() => {
    onTopologyChange?.({ devices: [], links: [] });
  }, [onTopologyChange]);

  // Refit when devices appear/disappear (never while just dragging).
  const deviceCount = topology.devices.length;
  useEffect(() => {
    if (!editable || !rfRef.current) return;
    rfRef.current.fitView({ padding: 0.3, duration: 250 });
  }, [editable, deviceCount]);

  const activeMap = useMemo(
    () => new Map(activeEdges.map((a) => [a.linkId, a])),
    [activeEdges]
  );

  const edges = useMemo<PacketEdgeType[]>(() => {
    const list: PacketEdgeType[] = topology.links.map((link) => {
      const active = activeMap.get(link.id);
      return {
        id: link.id,
        source: link.source,
        target: link.target,
        type: "packet",
        deletable: editable,
        selected: selectedEdgeIds.includes(link.id),
        data: {
          active: !!active,
          reversed: active?.reversed ?? false,
          animKey,
          durationSec,
        },
      };
    });
    return list;
  }, [topology, activeMap, animKey, durationSec, editable, selectedEdgeIds]);

  const visibleNodes = useMemo<DeviceNodeType[]>(() => {
    return nodes.map((node) => {
      const device = node.data.device;
      let highlight: NodeHighlight = null;
      if (node.id === senderId) highlight = drop ? "drop" : "send";
      if (node.id === receiverId) highlight = drop ? "drop" : "recv";
      return {
        ...node,
        draggable: editable,
        data: {
          ...node.data,
          device,
          highlight,
          editable,
          onRequestDelete: requestDelete,
        },
      };
    });
  }, [nodes, senderId, receiverId, drop, editable, requestDelete]);

  const dragGhostKind = dragKind
    ? TOOLBOX.find((t) => t.kind === dragKind.kind)
    : null;

  return (
    <div
      ref={containerRef}
      className="relative h-[360px] w-full overflow-hidden rounded-xl border bg-background sm:h-[440px] lg:h-[520px]"
    >
      <ReactFlow
        nodes={visibleNodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onNodeClick={handleNodeClick}
        onInit={(instance) => {
          rfRef.current = instance;
        }}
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
        deleteKeyCode={editable ? ["Backspace", "Delete"] : null}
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

        {editable ? (
          <Panel position="top-left">
            <div className="nl-toolbox rounded-lg border bg-card/95 p-2.5 shadow-sm backdrop-blur">
              <p className="mb-1.5 px-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Device Toolbox
              </p>
              <div className="flex items-center gap-1.5">
                {TOOLBOX.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    title={`Drag a ${item.label} onto the canvas`}
                    aria-label={`Add ${item.label}`}
                    className="nl-tool-item flex flex-col items-center gap-1 rounded-lg border bg-background px-2.5 py-2 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      startDrag(item.kind, e.clientX, e.clientY);
                    }}
                  >
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-md",
                        item.iconClass
                      )}
                    >
                      <item.icon className="size-4" aria-hidden />
                    </span>
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Reset to starter"
                  title="Reset to the starting network"
                  className="nl-tool-item flex flex-col items-center gap-1 rounded-lg border bg-background px-2.5 py-2 text-[11px] font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={onResetTopology}
                >
                  <span className="flex size-7 items-center justify-center rounded-md bg-muted">
                    <RotateCcw className="size-4" aria-hidden />
                  </span>
                  Reset
                </button>
                <button
                  type="button"
                  aria-label="Clear Canvas"
                  title="Clear Canvas — remove every device and cable"
                  className="nl-tool-item flex flex-col items-center gap-1 rounded-lg border border-destructive/40 bg-background px-2.5 py-2 text-[11px] font-medium text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={clearCanvas}
                >
                  <span className="flex size-7 items-center justify-center rounded-md bg-destructive/10">
                    <Trash2 className="size-4" aria-hidden />
                  </span>
                  Clear
                </button>
              </div>
            </div>
          </Panel>
        ) : (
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
        )}
      </ReactFlow>

      {editable && topology.devices.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="nl-canvas-hint rounded-xl border border-dashed bg-background/85 px-6 py-4 text-center text-sm font-medium text-muted-foreground backdrop-blur">
            Drag a Computer or Switch from the toolbox
            <br />
            to start building your network!
          </p>
        </div>
      )}

      {dragGhostKind && dragKind && (
        <div
          className="pointer-events-none fixed z-50 flex flex-col items-center gap-1 rounded-lg border bg-card px-3 py-2 text-[11px] font-medium shadow-lg"
          style={{ left: dragKind.x - 30, top: dragKind.y - 30 }}
          aria-hidden
        >
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-md",
              dragGhostKind.iconClass
            )}
          >
            <dragGhostKind.icon className="size-4" />
          </span>
          {dragGhostKind.label}
        </div>
      )}
    </div>
  );
}
