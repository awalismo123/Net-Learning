"use client";

import { getBezierPath, type Edge, type EdgeProps } from "@xyflow/react";
import { cn } from "@/lib/utils";

export type PacketEdgeData = {
  active: boolean;
  reversed: boolean;
  animKey: number;
  durationSec: number;
};

export type PacketEdgeType = Edge<PacketEdgeData, "packet">;

/**
 * A cable between two devices. While the current simulation step uses this
 * cable it glows, and a glowing packet dot travels along it — in the right
 * direction (reverse steps animate against the stored edge direction).
 * Sandbox mode adds a wide invisible hit area so cables are easy to click,
 * and a red selected style for deletion.
 */
export function PacketEdge({
  id,
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  data,
  selected,
}: EdgeProps<PacketEdgeType>) {
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.25,
  });

  const active = data?.active ?? false;
  const reversed = data?.reversed ?? false;
  const durationSec = data?.durationSec ?? 2;
  const animKey = data?.animKey ?? 0;

  return (
    <>
      {/* Wide invisible hit target — makes cables clickable/selectable */}
      <path d={path} fill="none" className="nl-edge-hit" />
      <path
        id={id}
        d={path}
        fill="none"
        className={cn(
          active && "nl-edge-active",
          !active && "nl-edge",
          selected && "nl-edge-selected"
        )}
      />
      {active && (
        <>
          {/* Soft halo */}
          <circle r={12} className="nl-packet-halo" key={`halo-${animKey}`}>
            <animateMotion
              dur={`${durationSec}s`}
              repeatCount="indefinite"
              path={path}
              keyPoints={reversed ? "1;0" : "0;1"}
              keyTimes="0;1"
              calcMode="linear"
            />
          </circle>
          {/* The packet itself */}
          <circle r={6} className="nl-packet-dot" key={`dot-${animKey}`}>
            <animateMotion
              dur={`${durationSec}s`}
              repeatCount="indefinite"
              path={path}
              keyPoints={reversed ? "1;0" : "0;1"}
              keyTimes="0;1"
              calcMode="linear"
            />
          </circle>
        </>
      )}
    </>
  );
}
