"use client";

import type { ReactNode } from "react";
import { Play } from "lucide-react";

import { SimulatorLab } from "@/components/simulator/SimulatorLab";
import type { Topology } from "@/lib/simulator/types";

/**
 * Phase 2B — the lesson wrapper around the simulator: a clear
 * "Interactive Simulation:" header, a one-line instruction, the lab itself,
 * and a slot below it (used to reveal "Mark as Complete" after a finished
 * run).
 */
export function LessonSimulator({
  topology,
  sourceId,
  destinationId,
  onSimulationComplete,
  children,
}: {
  topology: Topology;
  sourceId: string;
  destinationId: string;
  onSimulationComplete?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-muted/25 p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400">
          <Play className="size-4.5" aria-hidden />
        </span>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground sm:text-base">
            Interactive Simulation:
          </h3>
          <p className="mt-0.5 text-sm text-foreground/85 sm:text-[15px]">
            Click &quot;Send Ping&quot; and watch how the packet moves!
          </p>
        </div>
      </div>

      <SimulatorLab
        topology={topology}
        sourceId={sourceId}
        destinationId={destinationId}
        onSimulationComplete={onSimulationComplete}
      />

      {children}
    </div>
  );
}
