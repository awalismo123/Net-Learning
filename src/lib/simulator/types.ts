/**
 * Shared types for the visual network simulator (Phase 2A).
 * The engine in engine.ts is a PURE module — no React imports allowed there.
 */

export type DeviceKind = "pc" | "switch" | "router";

export interface Device {
  id: string;
  kind: DeviceKind;
  /** Display name, e.g. "PC-A". */
  name: string;
  /** Switches have no IP address. */
  ip?: string;
  subnetMask?: string;
  /** The router this device sends unknown-network traffic to. */
  defaultGateway?: string;
  /** Hardware (MAC) address — every device has one. */
  mac: string;
}

export interface Link {
  id: string;
  source: string;
  target: string;
}

export interface Topology {
  devices: Device[];
  links: Link[];
}

export type SimulationStepKind =
  | "arp-request"
  | "arp-reply"
  | "icmp-request"
  | "icmp-reply"
  | "drop";

export interface SimulationStep {
  /** 1-based position in the simulation. */
  stepNumber: number;
  kind: SimulationStepKind;
  fromDeviceId: string;
  toDeviceId: string;
  /** true = frame is shouted to every device on the local network. */
  broadcast: boolean;
  ethernet: { srcMac: string; dstMac: string };
  ip: { srcIp: string; dstIp: string };
  /** ONE simple-English sentence a 12-year-old understands. */
  narration: string;
}
