"use client";

import {
  CircleX,
  Reply,
  Send,
  ShieldQuestion,
  Undo2,
} from "lucide-react";

import type { SimulationStep, SimulationStepKind } from "@/lib/simulator/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const KIND_META: Record<
  SimulationStepKind,
  { label: string; icon: typeof Send }
> = {
  "arp-request": { label: "Asking for an address", icon: ShieldQuestion },
  "arp-reply": { label: "Address answered", icon: Reply },
  "icmp-request": { label: "Ping going out", icon: Send },
  "icmp-reply": { label: "Ping coming back", icon: Undo2 },
  drop: { label: "Packet dropped", icon: CircleX },
};

/**
 * The current narration sentence plus a "Step 3 of 8" counter.
 * Announced to screen readers via aria-live.
 */
export function NarrationBar({
  step,
  totalSteps,
}: {
  step: SimulationStep;
  totalSteps: number;
}) {
  const meta = KIND_META[step.kind];
  const Icon = meta.icon;
  const isDrop = step.kind === "drop";

  return (
    <div
      className={cn(
        "rounded-xl border p-4 sm:p-5",
        isDrop
          ? "border-destructive/50 bg-destructive/5"
          : "bg-card shadow-sm"
      )}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <Badge variant={isDrop ? "destructive" : "secondary"}>
          <Icon className="size-3" />
          {meta.label}
        </Badge>
        <span
          className={cn(
            "text-sm font-medium tabular-nums text-muted-foreground",
            isDrop && "text-destructive"
          )}
        >
          Step {step.stepNumber} of {totalSteps}
        </span>
      </div>
      <p
        key={step.stepNumber}
        className="nl-narration text-base font-medium leading-relaxed sm:text-lg"
      >
        {step.narration}
      </p>
    </div>
  );
}
