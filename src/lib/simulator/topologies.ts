import type { Topology } from "./types";

/**
 * Lab 1 — PC-A and PC-B on the same switch, same subnet.
 * The ping stays on one network: ARP first, then ICMP both ways.
 */
export const sameSubnetTopology: Topology = {
  devices: [
    {
      id: "pc-a",
      kind: "pc",
      name: "PC-A",
      ip: "192.168.1.10",
      subnetMask: "255.255.255.0",
      mac: "02:00:00:00:00:0a",
    },
    {
      id: "switch-1",
      kind: "switch",
      name: "Switch",
      mac: "02:00:00:00:00:10",
    },
    {
      id: "pc-b",
      kind: "pc",
      name: "PC-B",
      ip: "192.168.1.20",
      subnetMask: "255.255.255.0",
      mac: "02:00:00:00:00:0b",
    },
  ],
  links: [
    { id: "l-a-sw", source: "pc-a", target: "switch-1" },
    { id: "l-sw-b", source: "switch-1", target: "pc-b" },
  ],
};

/**
 * Lab 2 — PC-A and PC-B on DIFFERENT networks, joined by two routers.
 * The ping must cross routers: MACs get rewritten at every hop while the
 * IP addresses stay exactly the same.
 */
export const crossSubnetTopology: Topology = {
  devices: [
    {
      id: "pc-a",
      kind: "pc",
      name: "PC-A",
      ip: "192.168.1.10",
      subnetMask: "255.255.255.0",
      defaultGateway: "192.168.1.1",
      mac: "02:00:00:00:00:0a",
    },
    {
      id: "switch-1",
      kind: "switch",
      name: "Switch 1",
      mac: "02:00:00:00:00:10",
    },
    {
      id: "router-1",
      kind: "router",
      name: "Router 1",
      ip: "192.168.1.1",
      subnetMask: "255.255.255.0",
      mac: "02:00:00:00:00:01",
    },
    {
      id: "router-2",
      kind: "router",
      name: "Router 2",
      ip: "192.168.2.1",
      subnetMask: "255.255.255.0",
      mac: "02:00:00:00:00:02",
    },
    {
      id: "switch-2",
      kind: "switch",
      name: "Switch 2",
      mac: "02:00:00:00:00:20",
    },
    {
      id: "pc-b",
      kind: "pc",
      name: "PC-B",
      ip: "192.168.2.20",
      subnetMask: "255.255.255.0",
      defaultGateway: "192.168.2.1",
      mac: "02:00:00:00:00:0b",
    },
  ],
  links: [
    { id: "l1", source: "pc-a", target: "switch-1" },
    { id: "l2", source: "switch-1", target: "router-1" },
    { id: "l3", source: "router-1", target: "router-2" },
    { id: "l4", source: "router-2", target: "switch-2" },
    { id: "l5", source: "switch-2", target: "pc-b" },
  ],
};

/**
 * Sandbox starter — 2 PCs and 1 switch, pre-wired and pre-addressed so
 * the first ping works. Learners can then add devices, change IPs, or
 * break the network on purpose.
 */
export const sandboxStarterTopology: Topology = {
  devices: [
    {
      id: "pc-a",
      kind: "pc",
      name: "PC-A",
      ip: "192.168.1.10",
      subnetMask: "255.255.255.0",
      mac: "02:00:00:00:00:0a",
    },
    {
      id: "switch-1",
      kind: "switch",
      name: "Switch 1",
      mac: "02:00:00:00:00:cc",
    },
    {
      id: "pc-b",
      kind: "pc",
      name: "PC-B",
      ip: "192.168.1.20",
      subnetMask: "255.255.255.0",
      mac: "02:00:00:00:00:0b",
    },
  ],
  links: [
    { id: "l-a", source: "pc-a", target: "switch-1" },
    { id: "l-b", source: "switch-1", target: "pc-b" },
  ],
};
