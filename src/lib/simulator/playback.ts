/**
 * Pure helpers that turn the current SimulationStep into the visual state
 * the canvas needs: which cables glow, which devices are highlighted, and
 * how long a packet dot takes to cross one cable.
 */

import type { Link, SimulationStep, Topology } from "./types";

export interface ActiveEdge {
  linkId: string;
  /** true = packet travels against the link's stored source→target direction. */
  reversed: boolean;
}

export interface PlaybackFrame {
  activeEdges: ActiveEdge[];
  senderId?: string;
  receiverId?: string;
  drop: boolean;
  /** Changes every step so packet dots restart their journey. */
  animKey: number;
}

function adjacency(
  topology: Topology
): Map<string, { link: Link; other: string }[]> {
  const adj = new Map<string, { link: Link; other: string }[]>();
  const push = (id: string, entry: { link: Link; other: string }) => {
    const list = adj.get(id);
    if (list) list.push(entry);
    else adj.set(id, [entry]);
  };
  for (const link of topology.links) {
    push(link.source, { link, other: link.target });
    push(link.target, { link, other: link.source });
  }
  return adj;
}

export function findLinkBetween(
  topology: Topology,
  aId: string,
  bId: string
): Link | undefined {
  return topology.links.find(
    (l) =>
      (l.source === aId && l.target === bId) ||
      (l.source === bId && l.target === aId)
  );
}

/**
 * A broadcast reaches every cable on the local network — it floods through
 * switches but NEVER past a router (routers separate networks).
 */
export function floodFrom(topology: Topology, startId: string): ActiveEdge[] {
  const adj = adjacency(topology);
  const byId = new Map(topology.devices.map((d) => [d.id, d]));
  const visited = new Set<string>([startId]);
  const seenLinks = new Set<string>();
  const queue: string[] = [startId];
  const result: ActiveEdge[] = [];

  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const { link, other } of adj.get(current) ?? []) {
      if (seenLinks.has(link.id)) continue;
      seenLinks.add(link.id);
      // Traversal current→other; reversed when current is the stored target.
      result.push({ linkId: link.id, reversed: link.target === current });
      if (visited.has(other)) continue;
      visited.add(other);
      const device = byId.get(other);
      // Broadcasts stop at routers — they do not leak between networks.
      if (device && device.kind !== "router") queue.push(other);
    }
  }
  return result;
}

/**
 * Turns one SimulationStep into what the UI should show right now: which
 * cables glow, which devices highlight, and the animation key.
 *
 * `sourceId` / `destinationId` are the endpoints of the overall ping —
 * they anchor this signature to the architecture spec (the broadcast shout
 * always comes from the original sender).
 */
export function buildPlaybackFrame(
  topology: Topology,
  sourceId: string,
  destinationId: string,
  step: SimulationStep
): PlaybackFrame {
  const base = {
    senderId: step.fromDeviceId,
    receiverId: step.toDeviceId,
    animKey: step.stepNumber,
  };

  if (step.kind === "drop") {
    return { ...base, activeEdges: [], drop: true };
  }

  if (step.broadcast) {
    return {
      ...base,
      activeEdges: floodFrom(topology, sourceId),
      drop: false,
    };
  }

  const link = findLinkBetween(
    topology,
    step.fromDeviceId,
    step.toDeviceId
  );
  return {
    ...base,
    activeEdges: link
      ? [{ linkId: link.id, reversed: link.source === step.toDeviceId }]
      : [],
    drop: false,
  };
}
