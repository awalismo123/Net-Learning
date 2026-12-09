/**
 * Phase 2B — which lessons and labs get an embedded simulator.
 *
 * Lesson mapping: module id (or its friendly key) → the Topology rendered
 * inside Step 3 ("How does it work?"). Modules without an entry simply keep
 * the existing VisualPlaceholder container.
 */
import type { Topology } from "@/lib/simulator/types";
import {
  crossSubnetTopology,
  sameSubnetTopology,
} from "@/lib/simulator/topologies";

/** Friendly module keys → simulation shown in the lesson's Step 3. */
export const LESSON_TOPOLOGIES: Record<string, Topology> = {
  "what-is-a-network": sameSubnetTopology,
  "ip-addresses": sameSubnetTopology,
  "routers-switches": crossSubnetTopology,
};

/** Seed module UUIDs → their friendly keys (both spellings are accepted). */
const MODULE_KEYS: Record<string, string> = {
  "00000000-0000-4000-8000-000000000001": "what-is-a-network",
  "00000000-0000-4000-8000-000000000002": "ip-addresses",
  "00000000-0000-4000-8000-000000000004": "routers-switches",
};

/** Returns the lesson's simulation, or null when the lesson has none yet. */
export function getLessonTopology(moduleId: string): Topology | null {
  const key = MODULE_KEYS[moduleId] ?? moduleId;
  return LESSON_TOPOLOGIES[key] ?? null;
}

const DEVICE_KINDS = new Set(["pc", "switch", "router"]);

/**
 * Narrow a `labs.initial_topology_json` row to the simulator `Topology`
 * shape (older rows stored a different JSON format — those fall back to a
 * card without a canvas instead of crashing).
 */
export function isTopology(value: unknown): value is Topology {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Partial<Topology>;
  if (!Array.isArray(t.devices) || !Array.isArray(t.links)) return false;
  const ids = new Set<string>();
  for (const d of t.devices) {
    if (
      typeof d?.id !== "string" ||
      !DEVICE_KINDS.has(d.kind) ||
      typeof d.name !== "string" ||
      typeof d.mac !== "string"
    ) {
      return false;
    }
    ids.add(d.id);
  }
  for (const l of t.links) {
    if (typeof l?.id !== "string" || !ids.has(l.source) || !ids.has(l.target)) {
      return false;
    }
  }
  return true;
}

/** First PC = ping source, last PC = destination (labs are ping exercises). */
export function derivePingEndpoints(
  topology: Topology
): { sourceId: string; destinationId: string } | null {
  const pcs = topology.devices.filter((d) => d.kind === "pc");
  if (pcs.length < 2) return null;
  return { sourceId: pcs[0].id, destinationId: pcs[pcs.length - 1].id };
}
