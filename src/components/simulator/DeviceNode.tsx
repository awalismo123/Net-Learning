"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { Monitor, Router as RouterIcon, Trash2, Waypoints } from "lucide-react";

import type { Device } from "@/lib/simulator/types";
import { cn } from "@/lib/utils";

export type NodeHighlight = "send" | "recv" | "drop" | null;

export type DeviceNodeData = {
  device: Device;
  highlight: NodeHighlight;
  /** Sandbox mode: handles connect + the node shows a delete button when selected. */
  editable?: boolean;
  onRequestDelete?: (deviceId: string) => void;
};

export type DeviceNodeType = Node<DeviceNodeData, "device">;

const KIND_STYLE: Record<
  Device["kind"],
  {
    icon: typeof Monitor;
    iconClass: string;
    label: string;
  }
> = {
  pc: {
    icon: Monitor,
    iconClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    label: "Computer",
  },
  switch: {
    icon: Waypoints,
    iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    label: "Switch",
  },
  router: {
    icon: RouterIcon,
    iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    label: "Router",
  },
};

/**
 * Custom React Flow node: one card per device showing its name, IP and
 * MAC address, with a glow ring while it is sending / receiving / dropping.
 * In sandbox mode a selected node shows its delete button.
 */
export function DeviceNode({
  data,
  selected,
}: NodeProps<DeviceNodeType>) {
  const { device, highlight, editable, onRequestDelete } = data;
  const style = KIND_STYLE[device.kind];
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "relative w-[210px] rounded-xl border bg-card p-3.5 shadow-sm transition-all duration-300",
        highlight === "send" && "nl-node-send",
        highlight === "recv" && "nl-node-recv",
        highlight === "drop" && "nl-node-drop",
        selected && editable && "border-primary ring-2 ring-primary/30"
      )}
    >
      {editable && selected && (
        <button
          type="button"
          aria-label={`Delete ${device.name}`}
          title="Delete device"
          className="absolute -right-2.5 -top-2.5 z-10 flex size-7 items-center justify-center rounded-full border border-destructive/40 bg-destructive text-destructive-foreground shadow-md transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRequestDelete?.(device.id);
          }}
        >
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      )}

      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            style.iconClass
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight">
            {device.name || (
              <span className="font-normal italic text-muted-foreground">
                Unnamed
              </span>
            )}
          </p>
          <p className="text-[11px] text-muted-foreground">{style.label}</p>
        </div>
      </div>

      <div className="mt-2.5 space-y-1 text-[11px]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-sans text-muted-foreground">IP</span>
          {device.ip ? (
            <span className="truncate font-mono">{device.ip}</span>
          ) : (
            <span className="font-sans italic text-muted-foreground">none</span>
          )}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-sans text-muted-foreground">MAC</span>
          <span className="truncate font-mono">{device.mac}</span>
        </div>
      </div>

      <Handle
        type="target"
        position={Position.Left}
        isConnectable={!!editable}
        className="nl-node-handle"
      />
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={!!editable}
        className="nl-node-handle"
      />
    </div>
  );
}
