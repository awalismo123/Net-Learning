/**
 * The simulation engine — a PURE function that turns a topology plus a
 * source/destination pair into an ordered list of narrated steps.
 *
 * Rules it implements:
 *  - SAME SUBNET: broadcast ARP Request → unicast ARP Reply → ICMP Echo
 *    Request → ICMP Echo Reply, with correct MACs on every frame.
 *  - DIFFERENT SUBNET: ARP for the default gateway first; then the frame
 *    travels hop-by-hop. At every router the Layer-2 source/destination MACs
 *    are REWRITTEN, but Layer-3 source/destination IPs NEVER change.
 *    Switches forward frames by MAC without modifying anything.
 *  - No route → a single 'drop' step explained in simple English.
 *
 * No React imports. Node-testable in isolation.
 */

import type { Device, Link, SimulationStep, SimulationStepKind, Topology } from "./types";

/** The address every device listens to on its local network. */
export const BROADCAST_MAC = "ff:ff:ff:ff:ff:ff";

type StepDraft = Omit<SimulationStep, "stepNumber">;

/* ------------------------------------------------------------------ */
/* Small pure helpers                                                  */
/* ------------------------------------------------------------------ */

function parseIpv4(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    // Reject empty/whitespace-only octets and non-digit junk like "1e2".
    if (!/^\d+$/.test(part.trim())) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    value = (value << 8) | n;
  }
  return value >>> 0;
}

function isValidIpv4(ip: string | undefined): boolean {
  return !!ip && parseIpv4(ip) !== null;
}

function isValidMask(mask: string | undefined): boolean {
  if (!mask) return false;
  const m = parseIpv4(mask);
  if (m === null) return false;
  // A real subnet mask is a run of 1-bits followed by 0-bits (or all zeros).
  // Accept the common cases; reject nonsense like 255.0.255.0.
  const inverted = (~m) >>> 0;
  // inverted must be 0 ( /32 ) or of the form 000..011..1 (contiguous)
  return inverted === 0 || (inverted & (inverted + 1)) === 0;
}

/** Do these two devices sit on the same IP network? */
function sameSubnet(a: Device, b: Device): boolean {
  const aIp = a.ip?.trim();
  const bIp = b.ip?.trim();
  const aMask = a.subnetMask?.trim();
  const bMask = b.subnetMask?.trim();
  if (!aIp || !bIp || !aMask || !bMask) return false;
  const ipA = parseIpv4(aIp);
  const ipB = parseIpv4(bIp);
  const maskA = parseIpv4(aMask);
  const maskB = parseIpv4(bMask);
  if (ipA === null || ipB === null || maskA === null || maskB === null) return false;
  if (maskA !== maskB) return false;
  return (ipA & maskA) >>> 0 === (ipB & maskB) >>> 0;
}

/** Is `ip` inside the network defined by `hostIp/mask`? */
function inSameNetwork(ip: string, host: Device): boolean {
  const hostIp = host.ip?.trim();
  const hostMask = host.subnetMask?.trim();
  if (!ip || !hostIp || !hostMask) return false;
  const ipN = parseIpv4(ip);
  const hostN = parseIpv4(hostIp);
  const maskN = parseIpv4(hostMask);
  if (ipN === null || hostN === null || maskN === null) return false;
  return (ipN & maskN) >>> 0 === (hostN & maskN) >>> 0;
}

function buildAdjacency(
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

/** Shortest cable path (fewest hops) between two devices, or null. */
function findPath(topology: Topology, fromId: string, toId: string): Device[] | null {
  if (fromId === toId) {
    const only = topology.devices.find((d) => d.id === fromId);
    return only ? [only] : null;
  }
  const adj = buildAdjacency(topology);
  const previous = new Map<string, string>();
  const seen = new Set<string>([fromId]);
  const queue: string[] = [fromId];

  while (queue.length > 0) {
    const current = queue.shift() as string;
    if (current === toId) break;
    for (const { other } of adj.get(current) ?? []) {
      if (seen.has(other)) continue;
      seen.add(other);
      previous.set(other, current);
      queue.push(other);
    }
  }
  if (!seen.has(toId)) return null;

  const ids: string[] = [];
  let cursor = toId;
  for (;;) {
    ids.unshift(cursor);
    if (cursor === fromId) break;
    const prev = previous.get(cursor);
    if (prev === undefined) return null;
    cursor = prev;
  }
  const byId = new Map(topology.devices.map((d) => [d.id, d]));
  const path: Device[] = [];
  for (const id of ids) {
    const device = byId.get(id);
    if (!device) return null;
    path.push(device);
  }
  return path;
}

/**
 * Which MAC should this frame be addressed TO on this hop?
 * Skip switches — they are transparent — and aim at the next real
 * destination (a router, or the final device).
 */
function nextHopTarget(path: Device[], fromIndex: number): Device {
  for (let j = fromIndex; j < path.length; j++) {
    if (path[j].kind !== "switch") return path[j];
  }
  return path[path.length - 1];
}

/* ------------------------------------------------------------------ */
/* Narration — every line is ONE simple-English sentence               */
/* ------------------------------------------------------------------ */

function gatewayArpNarration(sender: Device, gatewayIp: string): string {
  return `${sender.name} doesn't know its router's hardware address yet, so it shouts to EVERY device: "Who has ${gatewayIp}?"`;
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export function simulate(
  topology: Topology,
  sourceId: string,
  destinationId: string
): SimulationStep[] {
  const drafts: StepDraft[] = [];
  const push = (draft: StepDraft) => {
    drafts.push(draft);
  };

  const byId = new Map(topology.devices.map((d) => [d.id, d]));
  const src = byId.get(sourceId);
  const dst = byId.get(destinationId);

  const drop = (
    fromId: string,
    toId: string,
    narration: string,
    ip: { srcIp: string; dstIp: string },
    ethernet: { srcMac: string; dstMac: string }
  ) => {
    push({
      kind: "drop",
      fromDeviceId: fromId,
      toDeviceId: toId,
      broadcast: false,
      ethernet,
      ip,
      narration,
    });
  };

  /* ---- guard rails ------------------------------------------------ */
  if (!src || !dst) {
    const message =
      !src && !dst
        ? "Add two computers to the canvas, then choose which one sends the ping and which one receives it."
        : !src
          ? "Pick a computer to send the ping from."
          : "Pick a computer to send the ping to.";
    drop(
      sourceId,
      destinationId,
      message,
      { srcIp: "", dstIp: "" },
      { srcMac: "", dstMac: "" }
    );
    return number(drafts);
  }

  const srcIp = src.ip?.trim() ?? "";
  const dstIp = dst.ip?.trim() ?? "";
  const srcMask = src.subnetMask?.trim() ?? "";
  const dstMask = dst.subnetMask?.trim() ?? "";
  const baseIp = { srcIp, dstIp };
  const baseMac = { srcMac: src.mac, dstMac: dst.mac };

  if (src.id === dst.id) {
    drop(
      src.id,
      dst.id,
      `${src.name} is already where the ping is going, so there is nothing to send.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!srcIp) {
    drop(
      src.id,
      dst.id,
      `${src.name} has no IP address, so it cannot send a ping.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!isValidIpv4(srcIp)) {
    drop(
      src.id,
      dst.id,
      `${src.name}'s IP address "${srcIp}" doesn't look right. An IP address should be four numbers separated by dots, like 192.168.1.10.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!dstIp) {
    drop(
      src.id,
      dst.id,
      `${dst.name} has no IP address, so you cannot ping it.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!isValidIpv4(dstIp)) {
    drop(
      src.id,
      dst.id,
      `${dst.name}'s IP address "${dstIp}" doesn't look right. An IP address should be four numbers separated by dots, like 192.168.1.20.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!srcMask) {
    drop(
      src.id,
      dst.id,
      `${src.name} has no subnet mask, so it can't tell which network it is on.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!isValidMask(srcMask)) {
    drop(
      src.id,
      dst.id,
      `${src.name}'s subnet mask "${srcMask}" doesn't look right. A common subnet mask is 255.255.255.0.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!dstMask) {
    drop(
      src.id,
      dst.id,
      `${dst.name} has no subnet mask, so ${src.name} can't tell if they are on the same network.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!isValidMask(dstMask)) {
    drop(
      src.id,
      dst.id,
      `${dst.name}'s subnet mask "${dstMask}" doesn't look right. A common subnet mask is 255.255.255.0.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (srcIp === dstIp) {
    drop(
      src.id,
      dst.id,
      `${src.name} and ${dst.name} both have the same IP address (${srcIp}). Every device needs its own IP address, so the ping can't be delivered.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  /* ---- shared: emit one step per cable hop for a unicast message --- */
  const emitUnicast = (
    kind: SimulationStepKind,
    path: Device[],
    ip: { srcIp: string; dstIp: string },
    narration: (args: {
      u: Device;
      v: Device;
      originator: Device;
      target: Device;
      index: number;
      isFirst: boolean;
      isLast: boolean;
    }) => string
  ) => {
    if (path.length < 2) return;
    let originator = path[0];
    const lastIndex = path.length - 2;
    for (let i = 0; i <= lastIndex; i++) {
      const u = path[i];
      const v = path[i + 1];
      // A router that the frame passes THROUGH re-originates it:
      // new source MAC = itself, destination MAC = next hop.
      if (u.kind === "router") originator = u;
      const target = nextHopTarget(path, i + 1);
      push({
        kind,
        fromDeviceId: u.id,
        toDeviceId: v.id,
        broadcast: false,
        ethernet: { srcMac: originator.mac, dstMac: target.mac },
        ip: { srcIp: ip.srcIp, dstIp: ip.dstIp },
        narration: narration({
          u,
          v,
          originator,
          target,
          index: i,
          isFirst: i === 0,
          isLast: i === lastIndex,
        }),
      });
    }
  };

  const routeNarration =
    (kind: "icmp-request" | "icmp-reply", path: Device[]) =>
    ({ u, v, originator, target, isFirst, isLast }: {
      u: Device;
      v: Device;
      originator: Device;
      target: Device;
      isFirst: boolean;
      isLast: boolean;
    }): string => {
      // The hop where a router rewrites the hardware addresses —
      // the single most important teaching moment.
      if (u.kind === "router" && !isFirst) {
        return `${u.name} swaps in NEW hardware addresses for the next hop, but the IP addresses stay exactly the same.`;
      }
      if (u.kind === "switch") {
        if (isLast) return `The switch hands the frame to ${v.name}.`;
        return `The switch forwards the frame to ${v.name} without changing a thing.`;
      }
      if (isFirst) {
        const verb =
          kind === "icmp-request"
            ? `${originator.name} sends the ping on its way to ${path[path.length - 1].name}`
            : `${originator.name} sends the reply on its way back to ${path[path.length - 1].name}`;
        return `${verb}, stamped with ${target.name}'s hardware address ${target.mac}.`;
      }
      return `${u.name} passes the frame along to ${v.name}.`;
    };

  /* ================= CASE 1: SAME SUBNET ========================== */
  if (sameSubnet(src, dst)) {
    const path = findPath(topology, src.id, dst.id);
    if (!path || path.length < 2) {
      drop(
        src.id,
        dst.id,
        `The ping is dropped because there is no cable path from ${src.name} to ${dst.name}.`,
        baseIp,
        baseMac
      );
      return number(drafts);
    }

    // 1) ARP Request — shouted to EVERYONE on the local network.
    push({
      kind: "arp-request",
      fromDeviceId: src.id,
      toDeviceId: dst.id,
      broadcast: true,
      ethernet: { srcMac: src.mac, dstMac: BROADCAST_MAC },
      ip: baseIp,
      narration: `${src.name} doesn't know ${dst.name}'s hardware address yet, so it shouts to EVERY device: "Who has ${dstIp}?"`,
    });

    // 2) ARP Reply — only the right device answers, straight back.
    const replyPath = [...path].reverse();
    emitUnicast(
      "arp-reply",
      replyPath,
      { srcIp: dstIp, dstIp: srcIp },
      ({ u, v, isFirst }) => {
        if (isFirst) {
          return `${dst.name} answers back: "That's me — my hardware address is ${dst.mac}."`;
        }
        if (u.kind === "switch") {
          return `The switch passes that answer along to ${v.name}.`;
        }
        return `${u.name} passes the answer along to ${v.name}.`;
      }
    );

    // 3) ICMP Echo Request — the actual ping.
    emitUnicast(
      "icmp-request",
      path,
      baseIp,
      routeNarration("icmp-request", path)
    );

    // 4) ICMP Echo Reply — the answer coming home.
    emitUnicast(
      "icmp-reply",
      replyPath,
      { srcIp: dstIp, dstIp: srcIp },
      routeNarration("icmp-reply", replyPath)
    );

    return number(drafts);
  }

  /* ================= CASE 2: DIFFERENT SUBNET ===================== */
  if (srcMask !== dstMask) {
    drop(
      src.id,
      dst.id,
      `${src.name} and ${dst.name} have different subnet masks (${srcMask} and ${dstMask}). Make both masks the same, like 255.255.255.0, so they can compare networks.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  const gwIp = src.defaultGateway?.trim() ?? "";
  if (!gwIp) {
    drop(
      src.id,
      dst.id,
      `The ping is dropped because ${src.name} has no router configured to reach ${dstIp}.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!isValidIpv4(gwIp)) {
    drop(
      src.id,
      dst.id,
      `${src.name}'s default gateway "${gwIp}" doesn't look right. It should be an IP address like 192.168.1.1.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  if (!inSameNetwork(gwIp, src)) {
    drop(
      src.id,
      dst.id,
      `${src.name}'s default gateway ${gwIp} is on a different network than ${src.name} (${srcIp}). The gateway must be on the same local network.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  const gateway = topology.devices.find((d) => d.ip?.trim() === gwIp);
  if (!gateway || !gateway.ip) {
    drop(
      src.id,
      dst.id,
      `The ping is dropped because ${src.name}'s router ${gwIp} is not part of this network.`,
      baseIp,
      baseMac
    );
    return number(drafts);
  }

  const gatewayIp = gateway.ip.trim();

  const pathToGateway = findPath(topology, src.id, gateway.id);
  if (!pathToGateway || pathToGateway.length < 2) {
    drop(
      src.id,
      gateway.id,
      `The ping is dropped because ${src.name} cannot reach its router ${gateway.name} over any cable.`,
      { srcIp: srcIp, dstIp: gatewayIp },
      baseMac
    );
    return number(drafts);
  }

  let route: Device[];
  if (gateway.id === dst.id) {
    route = pathToGateway;
  } else {
    const gatewayToDest = findPath(topology, gateway.id, dst.id);
    if (!gatewayToDest || gatewayToDest.length < 2) {
      drop(
        gateway.id,
        dst.id,
        `The ping is dropped because ${gateway.name} doesn't know any path to ${dst.name}.`,
        baseIp,
        { srcMac: gateway.mac, dstMac: dst.mac }
      );
      return number(drafts);
    }
    route = [...pathToGateway, ...gatewayToDest.slice(1)];
  }

  // 1) ARP Request for the GATEWAY — shouted to the local network only.
  push({
    kind: "arp-request",
    fromDeviceId: src.id,
    toDeviceId: gateway.id,
    broadcast: true,
    ethernet: { srcMac: src.mac, dstMac: BROADCAST_MAC },
    ip: { srcIp: srcIp, dstIp: gatewayIp },
    narration: gatewayArpNarration(src, gatewayIp),
  });

  // 2) ARP Reply from the gateway.
  emitUnicast(
    "arp-reply",
    [...pathToGateway].reverse(),
    { srcIp: gatewayIp, dstIp: srcIp },
    ({ u, v, isFirst }) => {
      if (isFirst) {
        return `${gateway.name} answers back: "That's me — my hardware address is ${gateway.mac}."`;
      }
      if (u.kind === "switch") {
        return `The switch passes that answer along to ${v.name}.`;
      }
      return `${u.name} passes the answer along to ${v.name}.`;
    }
  );

  // 3) ICMP Echo Request — hop-by-hop, MACs rewritten at every router.
  emitUnicast(
    "icmp-request",
    route,
    baseIp,
    routeNarration("icmp-request", route)
  );

  // 4) ICMP Echo Reply — back the same way, IPs still untouched.
  emitUnicast(
    "icmp-reply",
    [...route].reverse(),
    { srcIp: dstIp, dstIp: srcIp },
    routeNarration("icmp-reply", [...route].reverse())
  );

  return number(drafts);
}

/** Stamp 1-based step numbers onto every draft. */
function number(drafts: StepDraft[]): SimulationStep[] {
  return drafts.map((draft, index) => ({ ...draft, stepNumber: index + 1 }));
}
