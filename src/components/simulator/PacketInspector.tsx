"use client";

import { Cable, Globe } from "lucide-react";

import type { SimulationStep } from "@/lib/simulator/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * A value that flashes whenever it changes from the previous step —
 * so learners VISUALLY catch MACs changing at routers while IPs never do.
 */
function FlashValue({ value }: { value: string }) {
  return (
    <span className="nl-flash inline-block rounded px-1.5 py-0.5 font-mono text-[13px] font-medium">
      {value || "—"}
    </span>
  );
}

function HeaderRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="min-w-0 text-right">
        <FlashValue key={value} value={value} />
      </span>
    </div>
  );
}

/**
 * Side panel with the two header cards: Ethernet (Layer 2) and IP (Layer 3).
 * Stacks below the canvas on mobile.
 */
export function PacketInspector({ step }: { step: SimulationStep }) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Packet inspector
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Hardware (MAC) addresses change at routers. IP addresses never do.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Cable className="size-3.5 text-amber-500" />
            Ethernet header (Layer 2)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <HeaderRow label="Source MAC" value={step.ethernet.srcMac} />
          <HeaderRow label="Destination MAC" value={step.ethernet.dstMac} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Globe className="size-3.5 text-blue-500" />
            IP header (Layer 3)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <HeaderRow label="Source IP" value={step.ip.srcIp} />
          <HeaderRow label="Destination IP" value={step.ip.dstIp} />
        </CardContent>
      </Card>

      <p className="mt-auto hidden text-[11px] leading-relaxed text-muted-foreground lg:block">
        👀 Watch the MAC addresses flash on every router hop — the IP
        addresses stay still.
      </p>
    </div>
  );
}
